import type { Artist, Track, TournamentPayload } from './types'

export async function searchArtists(query: string): Promise<Artist[]> {
  const res = await fetch(`/api/artists?q=${encodeURIComponent(query)}`)
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Artist search failed')
  return data.artists as Artist[]
}

export async function startTournament(artistId: string): Promise<TournamentPayload> {
  const res = await fetch('/api/tournaments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ artistId }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Failed to start tournament')
  return data as TournamentPayload
}

export async function fetchPreviewUrl(
  trackName: string,
  artistName: string,
): Promise<string | null> {
  const res = await fetch('/api/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trackName, artistName }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Failed to fetch preview')
  return (data.previewUrl as string | null) ?? null
}

export type { Track }
