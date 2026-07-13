import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const spotifyPreviewFinder = require('spotify-preview-finder')

export async function findPreviewUrl(trackName, artistName) {
  try {
    const result = await spotifyPreviewFinder(trackName, artistName, 1)
    if (result.success && result.results?.length) {
      const urls = result.results[0].previewUrls || []
      if (urls.length) return urls[0]
    }
  } catch (err) {
    console.warn(`Preview lookup failed for "${trackName}":`, err.message)
  }
  return null
}
