import type { Artist, Track, TournamentPayload } from './types'

async function readJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text()
  try {
    return JSON.parse(text) as Record<string, unknown>
  } catch {
    throw new Error(
      res.ok
        ? 'Invalid JSON from server'
        : `Request failed (${res.status})`,
    )
  }
}

export async function searchArtists(query: string): Promise<Artist[]> {
  const res = await fetch(`/api/artists?q=${encodeURIComponent(query)}`)
  const data = await readJson(res)
  if (!res.ok) throw new Error(String(data.error || 'Artist search failed'))
  return data.artists as Artist[]
}

export async function startTournament(artistId: string): Promise<TournamentPayload> {
  const res = await fetch('/api/tournaments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ artistId }),
  })
  const data = await readJson(res)
  if (!res.ok) throw new Error(String(data.error || 'Failed to start tournament'))
  return data as TournamentPayload
}

/** Global queue so mobile (slower) doesn't fire two cold serverless scrapes at once. */
let previewChain: Promise<unknown> = Promise.resolve()

function enqueuePreview<T>(task: () => Promise<T>): Promise<T> {
  const next = previewChain.then(task, task)
  previewChain = next.then(
    () => undefined,
    () => undefined,
  )
  return next
}

export async function fetchPreviewUrl(
  trackName: string,
  artistName: string,
): Promise<string | null> {
  return enqueuePreview(async () => {
    let lastError: unknown

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch('/api/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trackName, artistName }),
        })
        const data = await readJson(res)
        if (!res.ok) {
          throw new Error(String(data.error || 'Failed to fetch preview'))
        }
        return (data.previewUrl as string | null) ?? null
      } catch (err) {
        lastError = err
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 400))
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('Failed to fetch preview')
  })
}

export type { Track }
