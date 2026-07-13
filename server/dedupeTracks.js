/**
 * Collapse the same song across albums/singles while keeping remixes and
 * distinct versions (live, acoustic, edit, mix, etc.) as separate tracks.
 */
export function dedupeTracks(tracks) {
  const seen = new Set()
  const out = []

  for (const track of tracks) {
    const key = trackIdentityKey(track.name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(track)
  }

  return out
}

function trackIdentityKey(name) {
  let s = String(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')

  // Featuring credits aren't part of the song identity.
  s = s.replace(
    /\s*[([{]\s*(feat\.?|ft\.?|featuring|with)\b[^)\]}]*[)\]}]/gi,
    '',
  )
  s = s.replace(/\s*[-–—]\s*(feat\.?|ft\.?|featuring|with)\b.*$/i, '')

  // Drop remaster / release-format noise so album vs single match.
  // Intentionally keep remix, mix, live, acoustic, edit, instrumental, etc.
  const dropSuffix =
    /(?:\s*[-–—:]\s*|\s*[([{])\s*(?:remaster(?:ed)?(?:\s+\d{2,4})?|bonus\s+track|album\s+version|single\s+version|original\s+version|mono|stereo|deluxe(?:\s+edition)?|explicit|clean(?:\s+version)?)\s*(?:[)\]}])?\s*$/i

  let prev
  do {
    prev = s
    s = s.replace(dropSuffix, '')
  } while (s !== prev)

  return s.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim()
}
