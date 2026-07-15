import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ProfileNav } from './components/ProfileNav'
import { AuthPage } from './pages/Auth'
import { Champion } from './pages/Champion'
import { Community } from './pages/Community'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { Match } from './pages/Match'
import { ProfilePage } from './pages/Profile'
import { SharedResultPage } from './pages/SharedResult'
import { useAuth } from './lib/auth'
import { loadSession, saveSession, type Screen } from './lib/session'
import {
  clearSharedResultFromUrl,
  readSharedResultFromLocation,
  type SharedResult,
} from './lib/shareResult'
import type { TournamentPayload, Track } from './lib/types'
import type { TournamentState } from './lib/tournament'

export default function App() {
  const { user } = useAuth()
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

  const goCommunity = useCallback(() => {
    setScreen({ name: 'community' })
  }, [])

  const goProfile = useCallback((userId: string) => {
    setScreen({ name: 'profile', userId })
  }, [])

  const goOwnProfile = useCallback(() => {
    if (!user) return
    setScreen({ name: 'profile', userId: user.id })
  }, [user])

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

  const showProfileNav =
    !sharedResult &&
    screen.name !== 'auth' &&
    screen.name !== 'profile' &&
    screen.name !== 'home' &&
    screen.name !== 'community'

  let body: ReactNode

  if (sharedResult) {
    body = <SharedResultPage result={sharedResult} onPlay={dismissShared} />
  } else if (screen.name === 'home') {
    body = (
      <Home
        onReady={onReady}
        onSignIn={goAuth}
        onHistory={goHistory}
        onProfile={goOwnProfile}
        onCommunity={goCommunity}
      />
    )
  } else if (screen.name === 'auth') {
    body = <AuthPage onBack={goHome} onSignedIn={goHome} />
  } else if (screen.name === 'history') {
    body = <History onBack={goHome} />
  } else if (screen.name === 'community') {
    body = <Community onBack={goHome} onOpenProfile={goProfile} />
  } else if (screen.name === 'profile') {
    body = <ProfilePage userId={screen.userId} onBack={goHome} />
  } else if (screen.name === 'match') {
    body = (
      <Match
        artist={screen.payload.artist}
        tracks={screen.payload.tracks}
        initialTournament={screen.tournament}
        onTournamentChange={onTournamentChange}
        onChampion={onChampion}
        onQuit={goHome}
      />
    )
  } else {
    body = (
      <Champion
        artist={screen.payload.artist}
        track={screen.track}
        onNewArtist={goHome}
        onSignIn={goAuth}
        onOpenProfile={goProfile}
      />
    )
  }

  return (
    <>
      {showProfileNav && <ProfileNav onOpenProfile={goOwnProfile} />}
      {body}
    </>
  )
}
