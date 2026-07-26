import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPreviewUrl } from '../lib/api'
import { warmNormalizedGain } from '../lib/loudness'
import type { Track } from '../lib/types'

type PreviewState = {
  url: string | null
  status: 'idle' | 'loading' | 'ready' | 'missing' | 'error'
}

const TERMINAL_OK = new Set(['ready', 'missing'])
const warmedUrls = new Set<string>()

/** Start downloading the MP3 so play feels instant once the user taps. */
function warmAudio(url: string) {
  if (!url || warmedUrls.has(url)) return
  warmedUrls.add(url)
  try {
    const audio = new Audio()
    audio.crossOrigin = 'anonymous'
    audio.preload = 'auto'
    audio.src = url
  } catch {
    warmedUrls.delete(url)
  }
  // Measure loudness in parallel so A/B levels match when playback starts.
  warmNormalizedGain(url)
}

/**
 * Resolves preview URLs on demand (cached by track id).
 * `priorityTracks` load first; `prefetchTracks` warm the rest in the background.
 */
export function useTrackPreviews(
  artistName: string,
  priorityTracks: Track[],
  prefetchTracks: Track[] = [],
) {
  const cacheRef = useRef(new Map<string, PreviewState>())
  const inflightRef = useRef(new Map<string, Promise<string | null>>())
  const [, bump] = useState(0)

  const getState = useCallback((track: Track): PreviewState => {
    if (track.previewUrl) {
      return { url: track.previewUrl, status: 'ready' }
    }
    return cacheRef.current.get(track.id) ?? { url: null, status: 'idle' }
  }, [])

  const load = useCallback(
    async (track: Track, opts?: { force?: boolean }) => {
      if (track.previewUrl) {
        warmAudio(track.previewUrl)
        return track.previewUrl
      }

      const existing = cacheRef.current.get(track.id)
      if (!opts?.force && existing && TERMINAL_OK.has(existing.status)) {
        if (existing.url) warmAudio(existing.url)
        return existing.url
      }
      if (!opts?.force && existing?.status === 'loading') {
        return inflightRef.current.get(track.id) ?? null
      }

      let promise = inflightRef.current.get(track.id)
      if (!promise || opts?.force) {
        cacheRef.current.set(track.id, { url: null, status: 'loading' })
        bump((n) => n + 1)

        promise = fetchPreviewUrl(track.name, track.artistName || artistName)
          .then((previewUrl) => {
            cacheRef.current.set(track.id, {
              url: previewUrl,
              status: previewUrl ? 'ready' : 'missing',
            })
            if (previewUrl) warmAudio(previewUrl)
            return previewUrl
          })
          .catch(() => {
            cacheRef.current.set(track.id, { url: null, status: 'error' })
            return null
          })
          .finally(() => {
            inflightRef.current.delete(track.id)
            bump((n) => n + 1)
          })

        inflightRef.current.set(track.id, promise)
      }

      return promise
    },
    [artistName],
  )

  const priorityKey = priorityTracks.map((t) => t.id).join('|')
  const prefetchKey = prefetchTracks.map((t) => t.id).join('|')

  useEffect(() => {
    const seen = new Set<string>()
    const ordered: Track[] = []

    for (const track of [...priorityTracks, ...prefetchTracks]) {
      if (seen.has(track.id)) continue
      seen.add(track.id)
      ordered.push(track)
    }

    for (const track of ordered) {
      void load(track)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistName, priorityKey, prefetchKey, load])

  const retry = useCallback(
    (track: Track) => {
      cacheRef.current.delete(track.id)
      inflightRef.current.delete(track.id)
      void load(track, { force: true })
    },
    [load],
  )

  return { getState, retry }
}
