import { useCallback, useEffect, useRef, useState } from 'react'

export function usePreviewPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audioRef.current = audio

    const onEnded = () => setPlayingId(null)
    audio.addEventListener('ended', onEnded)

    return () => {
      audio.removeEventListener('ended', onEnded)
      audio.pause()
      audio.src = ''
      audioRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
    setPlayingId(null)
  }, [])

  const toggle = useCallback(
    async (id: string, previewUrl: string | null) => {
      const audio = audioRef.current
      if (!audio || !previewUrl) return

      if (playingId === id) {
        stop()
        return
      }

      try {
        audio.pause()
        audio.src = previewUrl
        setPlayingId(id)
        await audio.play()
      } catch {
        setPlayingId(null)
      }
    },
    [playingId, stop],
  )

  return { playingId, toggle, stop }
}
