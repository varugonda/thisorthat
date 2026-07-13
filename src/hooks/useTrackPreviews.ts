import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPreviewUrl } from '../lib/api'
import type { Track } from '../lib/types'

type PreviewState = {
  url: string | null
  status: 'idle' | 'loading' | 'ready' | 'missing' | 'error'
}

const TERMINAL_OK = new Set(['ready', 'missing'])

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

  const load = useCallback(
    async (track: Track, opts?: { force?: boolean }) => {
      if (track.previewUrl) return track.previewUrl

      const existing = cacheRef.current.get(track.id)
      if (!opts?.force && existing && TERMINAL_OK.has(existing.status)) {
        return existing.url
      }
      if (!opts?.force && existing?.status === 'loading') {
        return inflightRef.current.get(track.id) ?? null
      }

      let promise = inflightRef.current.get(track.id)
      if (!promise || opts?.force) {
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
            bump((n) => n + 1)
          })

        inflightRef.current.set(track.id, promise)
      }

      return promise
    },
    [artistName],
  )

  const trackKey = tracks.map((t) => t.id).join('|')

  useEffect(() => {
    for (const track of tracks) {
      void load(track)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistName, trackKey, load])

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
