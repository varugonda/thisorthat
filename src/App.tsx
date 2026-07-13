import { useCallback, useEffect, useState } from 'react'
import { Champion } from './pages/Champion'
import { Home } from './pages/Home'
import { Match } from './pages/Match'
import { loadSession, saveSession, type Screen } from './lib/session'
import type { TournamentPayload, Track } from './lib/types'
import type { TournamentState } from './lib/tournament'

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => loadSession())

  useEffect(() => {
    saveSession(screen)
  }, [screen])

  const goHome = useCallback(() => {
    setScreen({ name: 'home' })
  }, [])

  const onReady = useCallback((payload: TournamentPayload) => {
    setScreen({ name: 'match', payload })
  }, [])

  const onChampion = useCallback((track: Track) => {
    setScreen((prev) => {
      if (prev.name !== 'match') return prev
      return { name: 'champion', payload: prev.payload, track }
    })
  }, [])

  const onTournamentChange = useCallback((tournament: TournamentState) => {
    setScreen((prev) => {
      if (prev.name !== 'match') return prev
      return { ...prev, tournament }
    })
  }, [])

  if (screen.name === 'home') {
    return <Home onReady={onReady} />
  }

  if (screen.name === 'match') {
    return (
      <Match
        artist={screen.payload.artist}
        tracks={screen.payload.tracks}
        initialTournament={screen.tournament}
        onTournamentChange={onTournamentChange}
        onChampion={onChampion}
        onQuit={goHome}
      />
    )
  }

  return (
    <Champion
      artist={screen.payload.artist}
      track={screen.track}
      onNewArtist={goHome}
    />
  )
}
