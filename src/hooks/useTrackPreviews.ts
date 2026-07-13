import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPreviewUrl } from '../lib/api'
import type { Track } from '../lib/types'

type PreviewState = {
  url: string | null
  status: 'idle' | 'loading' | 'ready' | 'missing' | 'error'
}

const TERMINAL = new Set(['ready', 'missing', 'error'])

/**
 * Resolves preview URLs for the given tracks on demand (cached by track id).
 * Uses an in-flight promise map so React StrictMode remounts don't lose fetches.
 */
export function useTrackPreviews(artistName: string, tracks: Track[]) {
  const cacheRef = useRef(new Map<string, PreviewState>())
  const inflightRef = useRef(new Map<string, Promise<string | null>>())
  const [, bump] = useState(0)

  const getState = useCallback((track: Track): PreviewState => {
    if (track.previewUrl) {
      return { url: track.previewUrl, status: 'ready' }
    }
    return cacheRef.current.get(track.id) ?? { url: null, status: 'idle' }
  }, [])

  const trackKey = tracks.map((t) => t.id).join('|')

  useEffect(() => {
    let cancelled = false

    async function resolve(track: Track) {
      if (track.previewUrl) return

      const existing = cacheRef.current.get(track.id)
      if (existing && TERMINAL.has(existing.status)) return

      let promise = inflightRef.current.get(track.id)
      if (!promise) {
        cacheRef.current.set(track.id, { url: null, status: 'loading' })
        bump((n) => n + 1)

        promise = fetchPreviewUrl(track.name, artistName)
          .then((previewUrl) => {
            cacheRef.current.set(track.id, {
              url: previewUrl,
              status: previewUrl ? 'ready' : 'missing',
            })
            return previewUrl
          })
          .catch(() => {
            cacheRef.current.set(track.id, { url: null, status: 'error' })
            return null
          })
          .finally(() => {
            inflightRef.current.delete(track.id)
          })

        inflightRef.current.set(track.id, promise)
      }

      await promise
      if (!cancelled) bump((n) => n + 1)
    }

    for (const track of tracks) {
      void resolve(track)
    }

    return () => {
      cancelled = true
    }
    // trackKey captures identity; tracks holds current objects for names.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistName, trackKey])

  return { getState }
}
