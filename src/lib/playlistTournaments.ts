import type { PlaylistMeta, Track, TournamentPayload } from './types'
import { supabase } from './supabase'

export type SharedPlaylistInput = {
  playlist: PlaylistMeta
  tracks: Track[]
}

export function buildPlaylistTournamentUrl(id: string): string {
  const url = new URL(window.location.origin)
  url.searchParams.set('pt', id)
  return url.toString()
}

export function readPlaylistTournamentIdFromLocation(): string | null {
  try {
    const raw = new URLSearchParams(window.location.search).get('pt')
    if (!raw) return null
    return raw.trim() || null
  } catch {
    return null
  }
}

export function clearPlaylistTournamentFromUrl(): void {
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('pt')) return
    url.searchParams.delete('pt')
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
  } catch {
    // ignore
  }
}

export async function createSharedPlaylistTournament(
  input: SharedPlaylistInput,
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user) {
    throw new Error('You must be signed in to share a playlist tournament')
  }

  const { data, error } = await supabase
    .from('playlist_tournaments')
    .insert({
      created_by: session.user.id,
      spotify_playlist_id: input.playlist.id,
      playlist_name: input.playlist.name,
      playlist_image: input.playlist.image,
      playlist_url: input.playlist.spotifyUrl,
      tracks: input.tracks,
    })
    .select('id')
    .single()

  if (error) throw error
  return data.id as string
}

export async function fetchSharedPlaylistTournament(
  id: string,
): Promise<TournamentPayload> {
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user) {
    throw new Error('Sign in to open this playlist tournament')
  }

  const { data, error } = await supabase
    .from('playlist_tournaments')
    .select(
      'id, spotify_playlist_id, playlist_name, playlist_image, playlist_url, tracks',
    )
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('Shared playlist tournament not found')

  const playlist: PlaylistMeta = {
    id: data.spotify_playlist_id as string,
    name: data.playlist_name as string,
    image: (data.playlist_image as string | null) ?? null,
    spotifyUrl: (data.playlist_url as string) || '',
  }

  return {
    mode: 'playlist',
    title: playlist.name,
    image: playlist.image,
    playlist,
    tracks: data.tracks as Track[],
    sharedId: data.id as string,
  }
}

export type CommunityPlaylistTournament = {
  id: string
  playlistName: string
  playlistImage: string | null
  creatorId: string
  creatorName: string
  createdAt: string
}

/** Recent shared playlist tournaments for the community feed. */
export async function listRecentPlaylistTournaments(
  limit = 30,
): Promise<CommunityPlaylistTournament[]> {
  if (!supabase) return []

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user) {
    throw new Error('Sign in to browse playlist tournaments')
  }

  const { data, error } = await supabase
    .from('playlist_tournaments')
    .select(
      'id, playlist_name, playlist_image, created_at, created_by, profiles(display_name)',
    )
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  return (data ?? []).map((row) => {
    const profile = row.profiles as
      | { display_name: string | null }
      | { display_name: string | null }[]
      | null
    const displayName = Array.isArray(profile)
      ? profile[0]?.display_name
      : profile?.display_name

    return {
      id: row.id as string,
      playlistName: row.playlist_name as string,
      playlistImage: (row.playlist_image as string | null) ?? null,
      creatorId: row.created_by as string,
      creatorName: displayName?.trim() || 'Player',
      createdAt: row.created_at as string,
    }
  })
}
