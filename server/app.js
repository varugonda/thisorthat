import express from 'express'
import cors from 'cors'
import {
  handleArtists,
  handleHealth,
  handlePlaylists,
  handlePreview,
  handleTournaments,
} from './handlers.js'

export function createApp() {
  const app = express()

  app.use(cors())
  app.use(express.json({ limit: '2mb' }))

  app.get('/api/health', (req, res) => void handleHealth(req, res))
  app.get('/api/artists', (req, res) => void handleArtists(req, res))
  app.post('/api/tournaments', (req, res) => void handleTournaments(req, res))
  app.post('/api/playlists', (req, res) => void handlePlaylists(req, res))
  app.post('/api/preview', (req, res) => void handlePreview(req, res))

  return app
}

const app = createApp()
export default app
