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
}

export type TournamentPayload = {
  artist: Artist
  tracks: Track[]
}
