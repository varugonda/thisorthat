import type { Track } from './types'

export const MAX_TOURNAMENT_TRACKS = 10

export type Matchup = {
  left: Track
  right: Track
}

/** King-of-the-hill: winner stays as left ("This"); next song enters as right ("That"). */
export type TournamentState = {
  incumbent: Track
  challenger: Track
  queue: Track[]
  matchIndex: number
  totalMatches: number
  champion: Track | null
}

export type CreateTournamentOptions = {
  /** When set, only the first N tracks are used after shuffle. Omit for uncapped. */
  maxTracks?: number
}

/** Fisher–Yates shuffle (copy). */
function shuffleTracks(tracks: Track[]): Track[] {
  const next = tracks.slice()
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

export function createTournament(
  tracks: Track[],
  options: CreateTournamentOptions = {},
): TournamentState {
  const capped =
    options.maxTracks != null ? tracks.slice(0, options.maxTracks) : tracks.slice()
  const seeds = shuffleTracks(capped)
  if (seeds.length < 2) {
    throw new Error('Need at least 2 tracks')
  }

  return {
    incumbent: seeds[0],
    challenger: seeds[1],
    queue: seeds.slice(2),
    matchIndex: 0,
    totalMatches: seeds.length - 1,
    champion: null,
  }
}

export function getCurrentMatchup(state: TournamentState): Matchup | null {
  if (state.champion) return null
  return {
    left: state.incumbent,
    right: state.challenger,
  }
}

export function pickWinner(state: TournamentState, winner: Track): TournamentState {
  if (state.champion) return state
  if (winner.id !== state.incumbent.id && winner.id !== state.challenger.id) {
    return state
  }

  const matchIndex = state.matchIndex + 1

  if (state.queue.length === 0) {
    return {
      ...state,
      matchIndex,
      champion: winner,
    }
  }

  const [next, ...queue] = state.queue
  return {
    ...state,
    incumbent: winner,
    challenger: next,
    queue,
    matchIndex,
  }
}

export function progressLabel(state: TournamentState): string {
  if (state.champion) return 'Champion'
  const total = Math.max(state.totalMatches, 1)
  const round = Math.min(state.matchIndex + 1, total)
  return `Round ${round} of ${total}`
}
