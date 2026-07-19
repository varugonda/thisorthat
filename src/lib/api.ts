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
  return normalizePayload(data)
}

export async function loadPlaylistTournament(url: string): Promise<TournamentPayload> {
  const res = await fetch('/api/playlists', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })
  const data = await readJson(res)
  if (!res.ok) throw new Error(String(data.error || 'Failed to load playlist'))
  return normalizePayload(data)
}

function normalizePayload(data: Record<string, unknown>): TournamentPayload {
  const mode = data.mode === 'playlist' ? 'playlist' : 'artist'
  if (mode === 'playlist') {
    return {
      mode: 'playlist',
      title: String(data.title || ''),
      image: (data.image as string | null) ?? null,
      playlist: data.playlist as TournamentPayload['playlist'],
      tracks: data.tracks as TournamentPayload['tracks'],
      sharedId: data.sharedId as string | undefined,
    }
  }

  const artist = data.artist as TournamentPayload['artist']
  return {
    mode: 'artist',
    title: String(data.title || artist?.name || ''),
    image: (data.image as string | null) ?? artist?.image ?? null,
    artist,
    tracks: data.tracks as TournamentPayload['tracks'],
  }
}

/** Cap concurrent preview scrapes so mobile/cold starts stay stable. */
const PREVIEW_CONCURRENCY = 2
let previewActive = 0
const previewWaiters: Array<() => void> = []

function acquirePreviewSlot(): Promise<void> {
  if (previewActive < PREVIEW_CONCURRENCY) {
    previewActive += 1
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    previewWaiters.push(() => {
      previewActive += 1
      resolve()
    })
  })
}

function releasePreviewSlot() {
  previewActive = Math.max(0, previewActive - 1)
  const next = previewWaiters.shift()
  if (next) next()
}

export async function fetchPreviewUrl(
  trackName: string,
  artistName: string,
): Promise<string | null> {
  await acquirePreviewSlot()
  try {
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
  } finally {
    releasePreviewSlot()
  }
}

export type { Track }
