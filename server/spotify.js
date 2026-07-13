import SpotifyWebApi from 'spotify-web-api-node'

const clientId = process.env.SPOTIFY_CLIENT_ID
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET

if (!clientId || !clientSecret) {
  console.warn(
    'Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET. Copy .env.example to .env and add credentials.',
  )
}

const spotify = new SpotifyWebApi({ clientId, clientSecret })

let tokenExpiresAt = 0

async function ensureToken() {
  if (Date.now() < tokenExpiresAt - 60_000) return

  const { body } = await spotify.clientCredentialsGrant()
  spotify.setAccessToken(body.access_token)
  tokenExpiresAt = Date.now() + body.expires_in * 1000
}

export async function searchArtists(query, limit = 8) {
  await ensureToken()
  const { body } = await spotify.searchArtists(query, { limit })
  return (body.artists?.items || []).map((a) => ({
    id: a.id,
    name: a.name,
    image: a.images?.[0]?.url || a.images?.[1]?.url || null,
    genres: a.genres?.slice(0, 3) || [],
    popularity: a.popularity ?? 0,
  }))
}

export async function getArtist(artistId) {
  await ensureToken()
  const { body } = await spotify.getArtist(artistId)
  return body
}

export async function getArtistTopTracks(artistId, market = 'US') {
  await ensureToken()
  const { body } = await spotify.getArtistTopTracks(artistId, market)
  return (body.tracks || []).map((t) => ({
    id: t.id,
    name: t.name,
    albumArt: t.album?.images?.[0]?.url || t.album?.images?.[1]?.url || null,
    spotifyUrl: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
    previewUrl: t.preview_url || null,
  }))
}
