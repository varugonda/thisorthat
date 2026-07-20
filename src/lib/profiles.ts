import { supabase } from './supabase'

export type Profile = {
  id: string
  displayName: string
  avatarUrl: string | null
  createdAt: string
}

export type UserPick = {
  artistId: string
  artistName: string
  trackId: string
  trackName: string
  albumArt: string | null
  spotifyUrl: string | null
  updatedAt: string
}

export type ArtistPicker = {
  userId: string
  displayName: string
  trackId: string
  trackName: string
}

const DISPLAY_NAME_RE = /^[a-zA-Z0-9_ ]{2,32}$/

export function validateDisplayName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ')
  if (!DISPLAY_NAME_RE.test(name)) {
    return 'Name must be 2–32 characters: letters, numbers, spaces, or underscores.'
  }
  return null
}

function mapProfile(row: {
  id: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
}): Profile {
  return {
    id: row.id,
    displayName: row.display_name?.trim() || 'Player',
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
  }
}

export async function getProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, created_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  if (!data) return null
  return mapProfile(data)
}

export async function updateDisplayName(displayName: string): Promise<Profile> {
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  const invalid = validateDisplayName(displayName)
  if (invalid) throw new Error(invalid)

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user) {
    throw new Error('You must be signed in to edit your profile')
  }

  const next = displayName.trim().replace(/\s+/g, ' ')
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: next })
    .eq('id', session.user.id)
    .select('id, display_name, avatar_url, created_at')
    .single()

  if (error) throw error
  return mapProfile(data)
}

export async function listUserPicks(userId: string): Promise<UserPick[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('artist_picks')
    .select(
      'artist_id, artist_name, track_id, track_name, album_art, spotify_url, updated_at',
    )
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })

  if (error) throw error

  return (data ?? []).map((row) => ({
    artistId: row.artist_id as string,
    artistName: row.artist_name as string,
    trackId: row.track_id as string,
    trackName: row.track_name as string,
    albumArt: (row.album_art as string | null) ?? null,
    spotifyUrl: (row.spotify_url as string | null) ?? null,
    updatedAt: row.updated_at as string,
  }))
}

export async function fetchArtistPickers(
  artistId: string,
): Promise<ArtistPicker[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('artist_picks')
    .select('user_id, track_id, track_name, profiles(display_name)')
    .eq('artist_id', artistId)
    .order('updated_at', { ascending: false })
    .limit(40)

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
      userId: row.user_id as string,
      displayName: displayName?.trim() || 'Player',
      trackId: row.track_id as string,
      trackName: row.track_name as string,
    }
  })
}

export type CommunityPick = {
  userId: string
  displayName: string
  artistId: string
  artistName: string
  trackId: string
  trackName: string
  albumArt: string | null
  updatedAt: string
}

function mapCommunityPick(row: {
  user_id: unknown
  artist_id: unknown
  artist_name: unknown
  track_id: unknown
  track_name: unknown
  album_art: unknown
  updated_at: unknown
  profiles: unknown
}): CommunityPick {
  const profile = row.profiles as
    | { display_name: string | null }
    | { display_name: string | null }[]
    | null
  const displayName = Array.isArray(profile)
    ? profile[0]?.display_name
    : profile?.display_name

  return {
    userId: row.user_id as string,
    displayName: displayName?.trim() || 'Player',
    artistId: row.artist_id as string,
    artistName: row.artist_name as string,
    trackId: row.track_id as string,
    trackName: row.track_name as string,
    albumArt: (row.album_art as string | null) ?? null,
    updatedAt: row.updated_at as string,
  }
}

/** Recent artist champion picks (excludes playlist-based crowns). */
export async function listRecentCommunityPicks(
  limit = 40,
): Promise<CommunityPick[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('artist_picks')
    .select(
      'user_id, artist_id, artist_name, track_id, track_name, album_art, updated_at, profiles(display_name)',
    )
    .not('artist_id', 'like', 'playlist:%')
    .order('updated_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  return (data ?? []).map(mapCommunityPick)
}

/** Recent playlist tournament crowns for the community Tournaments section. */
export async function listRecentPlaylistPicks(
  limit = 40,
): Promise<CommunityPick[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('artist_picks')
    .select(
      'user_id, artist_id, artist_name, track_id, track_name, album_art, updated_at, profiles(display_name)',
    )
    .like('artist_id', 'playlist:%')
    .order('updated_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  return (data ?? []).map(mapCommunityPick)
}
