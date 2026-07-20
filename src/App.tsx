import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ProfileNav } from './components/ProfileNav'
import { AuthPage } from './pages/Auth'
import { Champion } from './pages/Champion'
import { Community } from './pages/Community'
import { History } from './pages/History'
import { Home } from './pages/Home'
import { Match } from './pages/Match'
import { PlaylistLobby } from './pages/PlaylistLobby'
import { ProfilePage } from './pages/Profile'
import { SharedResultPage } from './pages/SharedResult'
import { useAuth } from './lib/auth'
import {
  clearPlaylistTournamentFromUrl,
  fetchSharedPlaylistTournament,
  readPlaylistTournamentIdFromLocation,
} from './lib/playlistTournaments'
import { loadSession, saveSession, type Screen } from './lib/session'
import {
  clearSharedResultFromUrl,
  readSharedResultFromLocation,
  type SharedResult,
} from './lib/shareResult'
import type { TournamentPayload, Track } from './lib/types'
import type { TournamentState } from './lib/tournament'

export default function App() {
  const { user, loading: authLoading } = useAuth()
  const [sharedResult, setSharedResult] = useState<SharedResult | null>(() =>
    readSharedResultFromLocation(),
  )
  const [pendingPlaylistId, setPendingPlaylistId] = useState<string | null>(() =>
    sharedResult ? null : readPlaylistTournamentIdFromLocation(),
  )
  const [ptBusy, setPtBusy] = useState(
    () => !sharedResult && Boolean(readPlaylistTournamentIdFromLocation()),
  )
  const [ptError, setPtError] = useState<string | null>(null)
  const [screen, setScreen] = useState<Screen>(() =>
    sharedResult || readPlaylistTournamentIdFromLocation()
      ? { name: 'home' }
      : loadSession(),
  )

  useEffect(() => {
    if (sharedResult) return
    saveSession(screen)
  }, [screen, sharedResult])

  useEffect(() => {
    if (sharedResult || !pendingPlaylistId || authLoading) return

    if (!user) {
      setPtBusy(false)
      setScreen({ name: 'auth' })
      return
    }

    let cancelled = false
    setPtBusy(true)
    setPtError(null)

    void fetchSharedPlaylistTournament(pendingPlaylistId)
      .then((payload) => {
        if (cancelled) return
        clearPlaylistTournamentFromUrl()
        setPendingPlaylistId(null)
        setScreen({ name: 'playlistLobby', payload })
      })
      .catch((err) => {
        if (cancelled) return
        clearPlaylistTournamentFromUrl()
        setPendingPlaylistId(null)
        setPtError(
          err instanceof Error ? err.message : 'Could not open playlist tournament',
        )
        setScreen({ name: 'home' })
      })
      .finally(() => {
        if (!cancelled) setPtBusy(false)
      })

    return () => {
      cancelled = true
    }
  }, [authLoading, pendingPlaylistId, sharedResult, user])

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

  const onPlaylistReady = useCallback((payload: TournamentPayload) => {
    setScreen({ name: 'playlistLobby', payload })
  }, [])

  const onPlayPlaylist = useCallback(() => {
    setScreen((prev) => {
      if (prev.name !== 'playlistLobby') return prev
      return { name: 'match', payload: prev.payload }
    })
  }, [])

  const onSharedPlaylistId = useCallback((id: string) => {
    setScreen((prev) => {
      if (prev.name !== 'playlistLobby') return prev
      return {
        ...prev,
        payload: { ...prev.payload, sharedId: id },
      }
    })
  }, [])

  const onAuthBack = useCallback(() => {
    if (pendingPlaylistId) {
      clearPlaylistTournamentFromUrl()
      setPendingPlaylistId(null)
      setPtBusy(false)
    }
    setScreen({ name: 'home' })
  }, [pendingPlaylistId])

  const onSignedIn = useCallback(() => {
    if (pendingPlaylistId) return
    setScreen({ name: 'home' })
  }, [pendingPlaylistId])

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
    !ptBusy &&
    screen.name !== 'auth' &&
    screen.name !== 'profile' &&
    screen.name !== 'home' &&
    screen.name !== 'community' &&
    screen.name !== 'playlistLobby'

  let body: ReactNode

  if (sharedResult) {
    body = <SharedResultPage result={sharedResult} onPlay={dismissShared} />
  } else if (ptBusy) {
    body = (
      <section className="home">
        <div className="home__atmosphere" aria-hidden="true" />
        <div className="home__content">
          <p className="home__status">Opening playlist tournament…</p>
        </div>
      </section>
    )
  } else if (screen.name === 'home') {
    body = (
      <Home
        onReady={onReady}
        onPlaylistReady={onPlaylistReady}
        onSignIn={goAuth}
        onHistory={goHistory}
        onProfile={goOwnProfile}
        onCommunity={goCommunity}
        playlistLinkError={ptError}
      />
    )
  } else if (screen.name === 'auth') {
    body = <AuthPage onBack={onAuthBack} onSignedIn={onSignedIn} />
  } else if (screen.name === 'history') {
    body = <History onBack={goHome} />
  } else if (screen.name === 'community') {
    body = (
      <Community
        onBack={goHome}
        onOpenProfile={goProfile}
        onOpenTournament={onPlaylistReady}
        onSignIn={goAuth}
      />
    )
  } else if (screen.name === 'profile') {
    body = <ProfilePage userId={screen.userId} onBack={goHome} />
  } else if (screen.name === 'playlistLobby') {
    body = (
      <PlaylistLobby
        payload={screen.payload}
        onPlay={onPlayPlaylist}
        onBack={goHome}
        onSharedId={onSharedPlaylistId}
      />
    )
  } else if (screen.name === 'match') {
    body = (
      <Match
        payload={screen.payload}
        initialTournament={screen.tournament}
        onTournamentChange={onTournamentChange}
        onChampion={onChampion}
        onQuit={goHome}
      />
    )
  } else {
    body = (
      <Champion
        payload={screen.payload}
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
