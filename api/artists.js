import { handleArtists } from '../server/handlers.js'

export const config = {
  runtime: 'nodejs',
  maxDuration: 10,
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  return handleArtists(req, res)
}
