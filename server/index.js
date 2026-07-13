import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import { searchArtists, getArtistTopTracks, getArtist } from './spotify.js'
import { enrichTracksWithPreviews } from './previews.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001
const isProd = process.env.NODE_ENV === 'production'

app.use(cors())
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/artists', async (req, res) => {
  const q = String(req.query.q || '').trim()
  if (!q) {
    return res.status(400).json({ error: 'Query parameter q is required' })
  }

  try {
    const artists = await searchArtists(q)
    res.json({ artists })
  } catch (err) {
    console.error('Artist search failed:', err)
    res.status(500).json({ error: err.message || 'Failed to search artists' })
  }
})

app.post('/api/tournaments', async (req, res) => {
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

    const seeded = topTracks.slice(0, 10)
    const tracks = await enrichTracksWithPreviews(seeded, artist.name)

    if (tracks.length < 2) {
      return res.status(422).json({
        error: 'Not enough tracks to run a tournament for this artist',
      })
    }

    res.json({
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
})

if (isProd) {
  const dist = path.join(__dirname, '..', 'dist')
  app.use(express.static(dist))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(dist, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`)
})
