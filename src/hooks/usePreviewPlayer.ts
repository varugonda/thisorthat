import { useCallback, useEffect, useRef, useState } from 'react'
import { getNormalizedGain, warmNormalizedGain } from '../lib/loudness'

const VOLUME_KEY = 'thisorthat:preview_volume'
const DEFAULT_VOLUME = 0.8

function readStoredVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY)
    if (raw == null) return DEFAULT_VOLUME
    const n = Number(raw)
    if (!Number.isFinite(n)) return DEFAULT_VOLUME
    return Math.min(1, Math.max(0, n))
  } catch {
    return DEFAULT_VOLUME
  }
}

/**
 * Shared preview audio: pause keeps position; switching tracks saves progress.
 * Per-track loudness is normalized so A/B matchups sound comparable.
 */
export function usePreviewPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const loadedIdRef = useRef<string | null>(null)
  const loadedUrlRef = useRef<string | null>(null)
  const positionsRef = useRef(new Map<string, number>())
  const userVolumeRef = useRef(readStoredVolume())
  const normGainRef = useRef(1)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [volume, setVolumeState] = useState(readStoredVolume)

  const applyOutputGain = useCallback(() => {
    const node = gainNodeRef.current
    if (!node) return
    // Allow boost above 1 so quiet previews can match louder ones.
    node.gain.value = Math.max(0, userVolumeRef.current * normGainRef.current)
  }, [])

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audio.crossOrigin = 'anonymous'
    // Output level is controlled by the GainNode (user volume × loudness norm).
    audio.volume = 1
    audioRef.current = audio

    let ctx: AudioContext | null = null
    let source: MediaElementAudioSourceNode | null = null
    try {
      ctx = new AudioContext()
      const gain = ctx.createGain()
      gain.gain.value = userVolumeRef.current
      source = ctx.createMediaElementSource(audio)
      source.connect(gain)
      gain.connect(ctx.destination)
      audioCtxRef.current = ctx
      gainNodeRef.current = gain
    } catch {
      // Web Audio unavailable — fall back to element volume only.
      audio.volume = userVolumeRef.current
      audio.crossOrigin = null
    }

    const onEnded = () => {
      if (loadedIdRef.current) {
        positionsRef.current.set(loadedIdRef.current, 0)
      }
      setPlayingId(null)
    }
    audio.addEventListener('ended', onEnded)

    return () => {
      audio.removeEventListener('ended', onEnded)
      audio.pause()
      audio.src = ''
      audioRef.current = null
      gainNodeRef.current = null
      try {
        source?.disconnect()
      } catch {
        // ignore
      }
      void ctx?.close().catch(() => {})
      audioCtxRef.current = null
    }
  }, [])

  const setVolume = useCallback(
    (next: number) => {
      const clamped = Math.min(1, Math.max(0, next))
      userVolumeRef.current = clamped
      setVolumeState(clamped)
      if (gainNodeRef.current) {
        applyOutputGain()
      } else if (audioRef.current) {
        audioRef.current.volume = clamped
      }
      try {
        localStorage.setItem(VOLUME_KEY, String(clamped))
      } catch {
        // ignore quota / private mode
      }
    },
    [applyOutputGain],
  )

  const ensureAudioContextRunning = useCallback(async () => {
    const ctx = audioCtxRef.current
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => {})
    }
  }, [])

  const applyNormForUrl = useCallback(
    async (url: string) => {
      warmNormalizedGain(url)
      const gain = await getNormalizedGain(url)
      // Ignore stale results if the user already switched tracks.
      if (loadedUrlRef.current !== url) return
      normGainRef.current = gain
      if (gainNodeRef.current) {
        applyOutputGain()
      }
    },
    [applyOutputGain],
  )

  const pause = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return

    if (loadedIdRef.current) {
      positionsRef.current.set(loadedIdRef.current, audio.currentTime)
    }
    audio.pause()
    setPlayingId(null)
  }, [])

  /** Hard stop and rewind current track (e.g. when advancing matches). */
  const stop = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    if (loadedIdRef.current) {
      positionsRef.current.set(loadedIdRef.current, 0)
    }
    audio.currentTime = 0
    setPlayingId(null)
  }, [])

  const play = useCallback(
    async (id: string, previewUrl: string | null) => {
      const audio = audioRef.current
      if (!audio || !previewUrl) return

      try {
        await ensureAudioContextRunning()

        if (loadedIdRef.current === id) {
          setPlayingId(id)
          await audio.play()
          void applyNormForUrl(previewUrl)
          return
        }

        if (loadedIdRef.current && !audio.paused) {
          positionsRef.current.set(loadedIdRef.current, audio.currentTime)
        }

        // Reset to unity norm until measurement finishes for the new track.
        normGainRef.current = 1
        if (gainNodeRef.current) applyOutputGain()
        else audio.volume = userVolumeRef.current

        audio.src = previewUrl
        loadedIdRef.current = id
        loadedUrlRef.current = previewUrl
        audio.currentTime = positionsRef.current.get(id) ?? 0
        setPlayingId(id)
        await audio.play()
        void applyNormForUrl(previewUrl)
      } catch {
        setPlayingId(null)
      }
    },
    [applyNormForUrl, applyOutputGain, ensureAudioContextRunning],
  )

  const toggle = useCallback(
    async (id: string, previewUrl: string | null) => {
      if (!previewUrl) return
      if (playingId === id) {
        pause()
        return
      }
      await play(id, previewUrl)
    },
    [playingId, pause, play],
  )

  return { playingId, volume, setVolume, play, pause, toggle, stop }
}
