import type { Track } from './types'
import { supabase } from './supabase'

const GUEST_ID_KEY = 'thisorthat:guest_id'

export type ChoiceContext = {
  id: string
  name: string
}

export type MatchChoiceInput = {
  tournamentId: string
  context: ChoiceContext
  matchIndex: number
  left: Track
  right: Track
  chosen: Track
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/** Stable anonymous id for this browser (localStorage). */
export function getOrCreateGuestId(): string {
  try {
    const existing = localStorage.getItem(GUEST_ID_KEY)
    if (existing) return existing
    const id = newId()
    localStorage.setItem(GUEST_ID_KEY, id)
    return id
  } catch {
    return newId()
  }
}

export function newTournamentId(): string {
  return newId()
}

/** Persist a single This/That pick for signed-in users or guests. */
export async function saveMatchChoice(input: MatchChoiceInput): Promise<boolean> {
  if (!supabase) return false

  const {
    data: { session },
  } = await supabase.auth.getSession()

  const base = {
    tournament_id: input.tournamentId,
    artist_id: input.context.id,
    artist_name: input.context.name,
    match_index: input.matchIndex,
    left_track_id: input.left.id,
    left_track_name: input.left.name,
    right_track_id: input.right.id,
    right_track_name: input.right.name,
    chosen_track_id: input.chosen.id,
    chosen_track_name: input.chosen.name,
  }

  const { error } = session?.user
    ? await supabase.from('match_choices').insert({
        ...base,
        user_id: session.user.id,
        is_guest: false,
        guest_id: null,
      })
    : await supabase.from('match_choices').insert({
        ...base,
        user_id: null,
        is_guest: true,
        guest_id: getOrCreateGuestId(),
      })

  if (error) throw error
  return true
}
