import { searchArtists, getArtistTopTracks, getArtist } from './spotify.js'
import { dedupeTracks } from './dedupeTracks.js'
import { findPreviewUrl } from './previews.js'

const MAX_TRACKS = 10

export async function handleHealth(_req, res) {
  res.status(200).json({ ok: true })
}

export async function handleArtists(req, res) {
  const q = String(req.query?.q || '').trim()
  if (!q) {
    return res.status(400).json({ error: 'Query parameter q is required' })
  }

  try {
    const artists = await searchArtists(q)
    res.status(200).json({ artists })
  } catch (err) {
    console.error('Artist search failed:', err)
    res.status(500).json({ error: err.message || 'Failed to search artists' })
  }
}

export async function handleTournaments(req, res) {
  const artistId = req.body?.artistId
  if (!artistId || typeof artistId !== 'string') {
    return res.status(400).json({ error: 'artistId is required' })
  }

  try {
    const [artist, topTracks] = await Promise.all([
      getArtist(artistId),
      getArtistTopTracks(artistId),
    ])

    if (!artist) {
      return res.status(404).json({ error: 'Artist not found' })
    }

    const tracks = dedupeTracks(topTracks).slice(0, MAX_TRACKS)

    if (tracks.length < 2) {
      return res.status(422).json({
        error: 'Not enough tracks to run a tournament for this artist',
      })
    }

    res.status(200).json({
      artist: {
        id: artist.id,
        name: artist.name,
        image: artist.images?.[0]?.url || null,
      },
      tracks,
    })
  } catch (err) {
    console.error('Tournament start failed:', err)
    res.status(500).json({ error: err.message || 'Failed to start tournament' })
  }
}

export async function handlePreview(req, res) {
  const trackName = String(req.body?.trackName || '').trim()
  const artistName = String(req.body?.artistName || '').trim()

  if (!trackName || !artistName) {
    return res.status(400).json({ error: 'trackName and artistName are required' })
  }

  try {
    const previewUrl = await findPreviewUrl(trackName, artistName)
    res.status(200).json({ previewUrl })
  } catch (err) {
    console.error('Preview lookup failed:', err)
    res.status(500).json({ error: err.message || 'Failed to fetch preview' })
  }
}
