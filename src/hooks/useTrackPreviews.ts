import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPreviewUrl } from '../lib/api'
import type { Track } from '../lib/types'

type PreviewState = {
  url: string | null
  status: 'idle' | 'loading' | 'ready' | 'missing' | 'error'
}

/**
 * Resolves preview URLs for the given tracks on demand (cached by track id).
 */
export function useTrackPreviews(artistName: string, tracks: Track[]) {
  const cacheRef = useRef(new Map<string, PreviewState>())
  const [, bump] = useState(0)

  const getState = useCallback((track: Track): PreviewState => {
    if (track.previewUrl) {
      return { url: track.previewUrl, status: 'ready' }
    }
    return cacheRef.current.get(track.id) ?? { url: null, status: 'idle' }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function resolve(track: Track) {
      if (track.previewUrl) return
      const existing = cacheRef.current.get(track.id)
      if (existing && existing.status !== 'idle') return

      cacheRef.current.set(track.id, { url: null, status: 'loading' })
      bump((n) => n + 1)

      try {
        const previewUrl = await fetchPreviewUrl(track.name, artistName)
        if (cancelled) return
        cacheRef.current.set(track.id, {
          url: previewUrl,
          status: previewUrl ? 'ready' : 'missing',
        })
      } catch {
        if (cancelled) return
        cacheRef.current.set(track.id, { url: null, status: 'error' })
      }
      bump((n) => n + 1)
    }

    for (const track of tracks) {
      void resolve(track)
    }

    return () => {
      cancelled = true
    }
  }, [artistName, tracks])

  return { getState }
}
