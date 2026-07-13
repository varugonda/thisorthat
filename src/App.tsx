import { useCallback, useEffect, useState } from 'react'
import { AuthPage } from './pages/Auth'
import { Champion } from './pages/Champion'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { Match } from './pages/Match'
import { SharedResultPage } from './pages/SharedResult'
import { loadSession, saveSession, type Screen } from './lib/session'
import {
  clearSharedResultFromUrl,
  readSharedResultFromLocation,
  type SharedResult,
} from './lib/shareResult'
import type { TournamentPayload, Track } from './lib/types'
import type { TournamentState } from './lib/tournament'

export default function App() {
  const [sharedResult, setSharedResult] = useState<SharedResult | null>(() =>
    readSharedResultFromLocation(),
  )
  const [screen, setScreen] = useState<Screen>(() =>
    readSharedResultFromLocation() ? { name: 'home' } : loadSession(),
  )

  useEffect(() => {
    if (sharedResult) return
    saveSession(screen)
  }, [screen, sharedResult])

  const dismissShared = useCallback(() => {
    clearSharedResultFromUrl()
    setSharedResult(null)
    setScreen({ name: 'home' })
  }, [])

  const goHome = useCallback(() => {
    setScreen({ name: 'home' })
  }, [])

  const goAuth = useCallback(() => {
    setScreen({ name: 'auth' })
  }, [])

  const goHistory = useCallback(() => {
    setScreen({ name: 'history' })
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

  if (sharedResult) {
    return <SharedResultPage result={sharedResult} onPlay={dismissShared} />
  }

  if (screen.name === 'home') {
    return <Home onReady={onReady} onSignIn={goAuth} onHistory={goHistory} />
  }

  if (screen.name === 'auth') {
    return <AuthPage onBack={goHome} onSignedIn={goHome} />
  }

  if (screen.name === 'history') {
    return <History onBack={goHome} />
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
      onSignIn={goAuth}
    />
  )
}
