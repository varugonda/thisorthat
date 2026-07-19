export type Artist = {
  id: string
  name: string
  image: string | null
  genres?: string[]
  popularity?: number
}

export type Track = {
  id: string
  name: string
  albumArt: string | null
  previewUrl: string | null
  spotifyUrl: string
  /** Per-track artist (required for playlist previews). */
  artistName?: string
}

export type PlaylistMeta = {
  id: string
  name: string
  image: string | null
  spotifyUrl: string
}

export type TournamentPayload = {
  mode: 'artist' | 'playlist'
  title: string
  image: string | null
  artist?: Artist
  playlist?: PlaylistMeta
  tracks: Track[]
  sharedId?: string
}
