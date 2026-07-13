import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const spotifyPreviewFinder = require('spotify-preview-finder')

const CONCURRENCY = 3

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length)
  let nextIndex = 0

  async function worker() {
    while (nextIndex < items.length) {
      const i = nextIndex++
      results[i] = await mapper(items[i], i)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  )
  return results
}

async function findPreviewUrl(trackName, artistName) {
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

/**
 * Enrich top tracks with preview URLs. Keeps tracks even when preview is missing.
 */
export async function enrichTracksWithPreviews(tracks, artistName) {
  return mapWithConcurrency(tracks, CONCURRENCY, async (track) => {
    if (track.previewUrl) {
      return track
    }

    const previewUrl = await findPreviewUrl(track.name, artistName)
    return { ...track, previewUrl }
  })
}
