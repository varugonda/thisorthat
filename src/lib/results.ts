import type { Track } from './types'
import { supabase } from './supabase'

export type SavedResult = {
  id: string
  artistId: string
  trackId: string
  artistName: string
  trackName: string
  albumArt: string | null
  spotifyUrl: string | null
  createdAt: string
}

export type LeaderboardEntry = {
  trackId: string
  trackName: string
  albumArt: string | null
  spotifyUrl: string | null
  pickCount: number
}

type ChampionshipInput = {
  context: { id: string; name: string }
  track: Track
}

/** Dedupes React Strict Mode / rapid remounts within a short window. */
const recentSaveKeys = new Map<string, number>()
const SAVE_DEDUP_MS = 4000

function claimSaveSlot(key: string): boolean {
  const now = Date.now()
  const prev = recentSaveKeys.get(key)
  if (prev != null && now - prev < SAVE_DEDUP_MS) return false
  recentSaveKeys.set(key, now)
  return true
}

function releaseSaveSlot(key: string): void {
  recentSaveKeys.delete(key)
}

/** Persist a champion for the signed-in user. Guests: no-op. */
export async function saveChampionship({
  context,
  track,
}: ChampionshipInput): Promise<boolean> {
  if (!supabase) return false

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user) return false

  const userId = session.user.id
  const dedupeKey = `${userId}:${context.id}:${track.id}`
  if (!claimSaveSlot(dedupeKey)) return true

  const row = {
    user_id: userId,
    artist_id: context.id,
    track_id: track.id,
    artist_name: context.name,
    track_name: track.name,
    album_art: track.albumArt,
    spotify_url: track.spotifyUrl,
  }

  try {
    const { error: historyError } = await supabase.from('results').insert(row)
    if (historyError) throw historyError

    const { error: pickError } = await supabase.from('artist_picks').upsert(
      {
        ...row,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,artist_id' },
    )
    if (pickError) throw pickError

    return true
  } catch (err) {
    releaseSaveSlot(dedupeKey)
    throw err
  }
}

export async function listMyResults(): Promise<SavedResult[]> {
  if (!supabase) return []

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user) return []

  const { data, error } = await supabase
    .from('results')
    .select(
      'id, artist_id, track_id, artist_name, track_name, album_art, spotify_url, created_at',
    )
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data ?? []).map((row) => ({
    id: row.id as string,
    artistId: row.artist_id as string,
    trackId: row.track_id as string,
    artistName: row.artist_name as string,
    trackName: row.track_name as string,
    albumArt: (row.album_art as string | null) ?? null,
    spotifyUrl: (row.spotify_url as string | null) ?? null,
    createdAt: row.created_at as string,
  }))
}

export async function fetchArtistLeaderboard(
  artistId: string,
): Promise<LeaderboardEntry[]> {
  if (!supabase) return []

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.user) return []

  const { data, error } = await supabase.rpc('artist_leaderboard', {
    p_artist_id: artistId,
  })

  if (error) throw error

  return (data ?? []).map(
    (row: {
      track_id: string
      track_name: string
      album_art: string | null
      spotify_url: string | null
      pick_count: number
    }) => ({
      trackId: row.track_id,
      trackName: row.track_name,
      albumArt: row.album_art ?? null,
      spotifyUrl: row.spotify_url ?? null,
      pickCount: row.pick_count,
    }),
  )
}
