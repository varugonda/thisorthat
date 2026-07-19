import type { TournamentState } from './tournament'
import type { TournamentPayload, Track } from './types'

const STORAGE_KEY = 'thisorthat:session'

export type Screen =
  | { name: 'home' }
  | { name: 'auth' }
  | { name: 'history' }
  | { name: 'community' }
  | { name: 'profile'; userId: string }
  | { name: 'playlistLobby'; payload: TournamentPayload }
  | { name: 'match'; payload: TournamentPayload; tournament?: TournamentState }
  | { name: 'champion'; payload: TournamentPayload; track: Track }

function isValidPayload(payload: unknown): payload is TournamentPayload {
  if (!payload || typeof payload !== 'object') return false
  const p = payload as TournamentPayload
  if (!Array.isArray(p.tracks) || p.tracks.length < 2) return false
  if (p.mode === 'playlist') return Boolean(p.playlist)
  if (p.mode === 'artist') return Boolean(p.artist)
  // Legacy sessions before mode existed
  return Boolean(p.artist)
}

function normalizePayload(payload: TournamentPayload): TournamentPayload {
  if (payload.mode === 'artist' || payload.mode === 'playlist') return payload
  if (payload.playlist) {
    return {
      ...payload,
      mode: 'playlist',
      title: payload.title || payload.playlist.name,
    }
  }
  return {
    ...payload,
    mode: 'artist',
    title: payload.title || payload.artist?.name || '',
    image: payload.image ?? payload.artist?.image ?? null,
  }
}

export function loadSession(): Screen {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return { name: 'home' }
    const parsed = JSON.parse(raw) as Screen
    if (!parsed || typeof parsed !== 'object' || !('name' in parsed)) {
      return { name: 'home' }
    }
    if (parsed.name === 'home') return { name: 'home' }
    // Auth / history / community / profile are ephemeral — don't resume into them.
    if (
      parsed.name === 'auth' ||
      parsed.name === 'history' ||
      parsed.name === 'community' ||
      parsed.name === 'profile'
    ) {
      return { name: 'home' }
    }
    if (parsed.name === 'playlistLobby' && isValidPayload(parsed.payload)) {
      return {
        name: 'playlistLobby',
        payload: normalizePayload(parsed.payload),
      }
    }
    if (parsed.name === 'match' && isValidPayload(parsed.payload)) {
      return {
        ...parsed,
        payload: normalizePayload(parsed.payload),
      }
    }
    if (
      parsed.name === 'champion' &&
      isValidPayload(parsed.payload) &&
      parsed.track
    ) {
      return {
        ...parsed,
        payload: normalizePayload(parsed.payload),
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return { name: 'home' }
}

export function saveSession(screen: Screen): void {
  try {
    if (
      screen.name === 'home' ||
      screen.name === 'auth' ||
      screen.name === 'history' ||
      screen.name === 'community' ||
      screen.name === 'profile'
    ) {
      sessionStorage.removeItem(STORAGE_KEY)
      return
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(screen))
  } catch {
    // ignore quota / private mode errors
  }
}
