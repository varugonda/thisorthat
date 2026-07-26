/** Target RMS for preview normalization (linear amplitude). */
const TARGET_RMS = 0.12
/** Keep gains out of extreme boost/cut ranges. */
const MIN_GAIN = 0.35
const MAX_GAIN = 3

const gainCache = new Map<string, number>()
const inflight = new Map<string, Promise<number>>()

let sharedCtx: AudioContext | null = null

function getMeasureContext(): AudioContext {
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new AudioContext()
  }
  return sharedCtx
}

function computeRms(buffer: AudioBuffer): number {
  const channels = buffer.numberOfChannels
  const length = buffer.length
  if (length === 0 || channels === 0) return TARGET_RMS

  // Skip edges — previews often have soft intros/outros.
  const start = Math.floor(length * 0.08)
  const end = Math.max(start + 1, Math.floor(length * 0.92))

  let sumSquares = 0
  let count = 0
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = start; i < end; i++) {
      const s = data[i]
      sumSquares += s * s
      count++
    }
  }

  if (count === 0) return TARGET_RMS
  return Math.sqrt(sumSquares / count)
}

export function gainFromRms(rms: number): number {
  if (!Number.isFinite(rms) || rms < 1e-5) return 1
  const raw = TARGET_RMS / rms
  return Math.min(MAX_GAIN, Math.max(MIN_GAIN, raw))
}

/**
 * Measure preview loudness and return a gain that maps it toward TARGET_RMS.
 * Results are cached by URL. Falls back to 1 if fetch/decode fails (e.g. CORS).
 */
export function getNormalizedGain(url: string): Promise<number> {
  const cached = gainCache.get(url)
  if (cached != null) return Promise.resolve(cached)

  let pending = inflight.get(url)
  if (pending) return pending

  pending = (async () => {
    try {
      const res = await fetch(url, { mode: 'cors', credentials: 'omit' })
      if (!res.ok) throw new Error(`loudness fetch ${res.status}`)
      const raw = await res.arrayBuffer()
      const ctx = getMeasureContext()
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {})
      }
      const decoded = await ctx.decodeAudioData(raw.slice(0))
      const gain = gainFromRms(computeRms(decoded))
      gainCache.set(url, gain)
      return gain
    } catch {
      gainCache.set(url, 1)
      return 1
    } finally {
      inflight.delete(url)
    }
  })()

  inflight.set(url, pending)
  return pending
}

/** Fire-and-forget warm so A/B matchups normalize before the user taps. */
export function warmNormalizedGain(url: string): void {
  if (!url || gainCache.has(url) || inflight.has(url)) return
  void getNormalizedGain(url)
}
