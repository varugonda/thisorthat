import type { TournamentState } from './tournament'
import type { TournamentPayload, Track } from './types'

const STORAGE_KEY = 'thisorthat:session'

export type Screen =
  | { name: 'home' }
  | { name: 'auth' }
  | { name: 'history' }
  | { name: 'match'; payload: TournamentPayload; tournament?: TournamentState }
  | { name: 'champion'; payload: TournamentPayload; track: Track }

export function loadSession(): Screen {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return { name: 'home' }
    const parsed = JSON.parse(raw) as Screen
    if (!parsed || typeof parsed !== 'object' || !('name' in parsed)) {
      return { name: 'home' }
    }
    if (parsed.name === 'home') return { name: 'home' }
    // Auth / history are ephemeral — don't resume into them.
    if (parsed.name === 'auth' || parsed.name === 'history') return { name: 'home' }
    if (parsed.name === 'match' && parsed.payload?.artist && parsed.payload?.tracks) {
      return parsed
    }
    if (
      parsed.name === 'champion' &&
      parsed.payload?.artist &&
      parsed.payload?.tracks &&
      parsed.track
    ) {
      return parsed
    }
  } catch {
    // ignore corrupt storage
  }
  return { name: 'home' }
}

export function saveSession(screen: Screen): void {
  try {
    if (screen.name === 'home' || screen.name === 'auth' || screen.name === 'history') {
      sessionStorage.removeItem(STORAGE_KEY)
      return
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(screen))
  } catch {
    // ignore quota / private mode errors
  }
}
