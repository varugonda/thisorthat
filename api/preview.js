import { handlePreview } from '../server/handlers.js'

export const config = {
  runtime: 'nodejs',
  maxDuration: 10,
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  // Vercel may leave body as a string depending on content-type
  if (typeof req.body === 'string') {
    try {
      req.body = JSON.parse(req.body || '{}')
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body' })
    }
  }

  return handlePreview(req, res)
}
