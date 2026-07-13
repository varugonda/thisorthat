import type { Track } from './types'

export type Matchup = {
  left: Track
  right: Track
}

export type TournamentState = {
  round: number
  remaining: Track[]
  winners: Track[]
  matchIndex: number
  totalMatchesThisRound: number
  champion: Track | null
}

function splitRound(seeds: Track[]): {
  remaining: Track[]
  byeWinners: Track[]
  totalMatches: number
} {
  const remaining = [...seeds]
  const byeWinners: Track[] = []

  if (remaining.length % 2 === 1) {
    byeWinners.push(remaining.pop()!)
  }

  return {
    remaining,
    byeWinners,
    totalMatches: remaining.length / 2,
  }
}

export function createTournament(tracks: Track[]): TournamentState {
  if (tracks.length < 2) {
    throw new Error('Need at least 2 tracks')
  }

  const { remaining, byeWinners, totalMatches } = splitRound(tracks)

  return {
    round: 1,
    remaining,
    winners: byeWinners,
    matchIndex: 0,
    totalMatchesThisRound: totalMatches,
    champion: null,
  }
}

export function getCurrentMatchup(state: TournamentState): Matchup | null {
  if (state.champion || state.remaining.length < 2) return null
  return {
    left: state.remaining[0],
    right: state.remaining[1],
  }
}

export function pickWinner(state: TournamentState, winner: Track): TournamentState {
  if (state.champion || state.remaining.length < 2) return state

  const [left, right, ...rest] = state.remaining
  if (winner.id !== left.id && winner.id !== right.id) return state

  const winners = [...state.winners, winner]
  const matchIndex = state.matchIndex + 1

  if (rest.length >= 2) {
    return {
      ...state,
      remaining: rest,
      winners,
      matchIndex,
    }
  }

  // Round finished — advance seeded winners (including byes)
  if (winners.length === 1) {
    return {
      ...state,
      remaining: [],
      winners: [],
      matchIndex,
      champion: winners[0],
    }
  }

  const next = splitRound(winners)

  if (next.remaining.length === 0 && next.byeWinners.length === 1) {
    return {
      round: state.round + 1,
      remaining: [],
      winners: [],
      matchIndex: 0,
      totalMatchesThisRound: 0,
      champion: next.byeWinners[0],
    }
  }

  return {
    round: state.round + 1,
    remaining: next.remaining,
    winners: next.byeWinners,
    matchIndex: 0,
    totalMatchesThisRound: next.totalMatches,
    champion: null,
  }
}

export function progressLabel(state: TournamentState): string {
  if (state.champion) return 'Champion'
  const total = Math.max(state.totalMatchesThisRound, 1)
  const match = Math.min(state.matchIndex + 1, total)
  return `Round ${state.round} · ${match}/${total}`
}
