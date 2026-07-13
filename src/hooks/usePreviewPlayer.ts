import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Shared preview audio: pause keeps position; switching tracks saves progress.
 */
export function usePreviewPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const loadedIdRef = useRef<string | null>(null)
  const positionsRef = useRef(new Map<string, number>())
  const [playingId, setPlayingId] = useState<string | null>(null)

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audioRef.current = audio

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
    }
  }, [])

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

  const play = useCallback(async (id: string, previewUrl: string | null) => {
    const audio = audioRef.current
    if (!audio || !previewUrl) return

    try {
      if (loadedIdRef.current === id) {
        setPlayingId(id)
        await audio.play()
        return
      }

      if (loadedIdRef.current && !audio.paused) {
        positionsRef.current.set(loadedIdRef.current, audio.currentTime)
      }

      audio.src = previewUrl
      loadedIdRef.current = id
      audio.currentTime = positionsRef.current.get(id) ?? 0
      setPlayingId(id)
      await audio.play()
    } catch {
      setPlayingId(null)
    }
  }, [])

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

  return { playingId, play, pause, toggle, stop }
}
