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

/** Accept open.spotify.com URLs, spotify: URIs, or raw playlist ids. */
export function parsePlaylistId(urlOrId) {
  const raw = String(urlOrId || '').trim()
  if (!raw) return null

  const uriMatch = raw.match(/^spotify:playlist:([a-zA-Z0-9]+)$/)
  if (uriMatch) return uriMatch[1]

  try {
    const url = new URL(raw)
    const parts = url.pathname.split('/').filter(Boolean)
    const playlistIdx = parts.indexOf('playlist')
    if (playlistIdx >= 0 && parts[playlistIdx + 1]) {
      return parts[playlistIdx + 1].split('?')[0]
    }
  } catch {
    // not a URL
  }

  if (/^[a-zA-Z0-9]+$/.test(raw)) return raw
  return null
}

export async function getPlaylist(playlistId) {
  await ensureToken()
  const { body } = await spotify.getPlaylist(playlistId)
  return {
    id: body.id,
    name: body.name,
    image: body.images?.[0]?.url || body.images?.[1]?.url || null,
    spotifyUrl:
      body.external_urls?.spotify || `https://open.spotify.com/playlist/${body.id}`,
  }
}

function mapPlaylistTrack(item) {
  const t = item?.track
  if (!t || t.is_local || !t.id) return null
  const artistName = t.artists?.[0]?.name || null
  if (!artistName) return null
  return {
    id: t.id,
    name: t.name,
    albumArt: t.album?.images?.[0]?.url || t.album?.images?.[1]?.url || null,
    spotifyUrl: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
    previewUrl: t.preview_url || null,
    artistName,
  }
}

/** Fetch every track in a public playlist (paginated, no hard cap). */
export async function getPlaylistTracks(playlistId) {
  await ensureToken()
  const tracks = []
  const seen = new Set()
  let offset = 0
  const limit = 100

  for (;;) {
    const { body } = await spotify.getPlaylistTracks(playlistId, {
      offset,
      limit,
      fields:
        'items(track(id,name,is_local,preview_url,external_urls,artists(name),album(images))),next,total',
    })

    for (const item of body.items || []) {
      const mapped = mapPlaylistTrack(item)
      if (!mapped || seen.has(mapped.id)) continue
      seen.add(mapped.id)
      tracks.push(mapped)
    }

    if (!body.next) break
    offset += limit
  }

  return tracks
}
