export type SharedResult = {
  artistName: string
  trackName: string
  spotifyUrl: string
  albumArt: string | null
}

type WirePayload = {
  v: 1
  a: string
  t: string
  s: string
  i?: string
}

const SPOTIFY_IMAGE_PREFIX = 'https://i.scdn.co/image/'

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(value: string): string {
  const padded = value + '='.repeat((4 - (value.length % 4)) % 4)
  const binary = atob(padded.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function compactAlbumArt(albumArt: string | null): string | undefined {
  if (!albumArt) return undefined
  if (albumArt.startsWith(SPOTIFY_IMAGE_PREFIX)) {
    return albumArt.slice(SPOTIFY_IMAGE_PREFIX.length)
  }
  return albumArt
}

function expandAlbumArt(image: string | undefined): string | null {
  if (!image) return null
  if (image.startsWith('http://') || image.startsWith('https://')) return image
  return `${SPOTIFY_IMAGE_PREFIX}${image}`
}

export function encodeSharedResult(result: SharedResult): string {
  const payload: WirePayload = {
    v: 1,
    a: result.artistName,
    t: result.trackName,
    s: result.spotifyUrl,
  }
  const image = compactAlbumArt(result.albumArt)
  if (image) payload.i = image
  return toBase64Url(JSON.stringify(payload))
}

export function decodeSharedResult(raw: string): SharedResult | null {
  try {
    const parsed = JSON.parse(fromBase64Url(raw)) as WirePayload
    if (
      !parsed ||
      parsed.v !== 1 ||
      typeof parsed.a !== 'string' ||
      typeof parsed.t !== 'string' ||
      typeof parsed.s !== 'string'
    ) {
      return null
    }
    return {
      artistName: parsed.a,
      trackName: parsed.t,
      spotifyUrl: parsed.s,
      albumArt: expandAlbumArt(parsed.i),
    }
  } catch {
    return null
  }
}

export function readSharedResultFromLocation(
  search = window.location.search,
): SharedResult | null {
  const raw = new URLSearchParams(search).get('r')
  if (!raw) return null
  return decodeSharedResult(raw)
}

export function buildSharedResultUrl(result: SharedResult): string {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('r', encodeSharedResult(result))
  return url.toString()
}

export function clearSharedResultFromUrl(): void {
  const url = new URL(window.location.href)
  if (!url.searchParams.has('r')) return
  url.searchParams.delete('r')
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
}
