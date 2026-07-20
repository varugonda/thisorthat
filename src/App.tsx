import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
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
  const [, setNavStack] = useState<Screen[]>([])
  const screenRef = useRef(screen)
  screenRef.current = screen

  useEffect(() => {
    if (sharedResult) return
    saveSession(screen)
  }, [screen, sharedResult])

  /** Push the current screen and navigate forward. */
  const navigate = useCallback((next: Screen) => {
    setNavStack((stack) => [...stack, screenRef.current])
    setScreen(next)
  }, [])

  /** Update the current screen without pushing history (in-place). */
  const replaceScreen = useCallback((next: Screen) => {
    setScreen(next)
  }, [])

  /** Reset to a screen and clear history (deep links, quit-to-home). */
  const resetTo = useCallback((next: Screen) => {
    setNavStack([])
    setScreen(next)
  }, [])

  const goBack = useCallback(() => {
    setNavStack((stack) => {
      if (stack.length === 0) {
        setScreen({ name: 'home' })
        return stack
      }
      const prev = stack[stack.length - 1]!
      setScreen(prev)
      return stack.slice(0, -1)
    })
  }, [])

  const goHome = useCallback(() => {
    resetTo({ name: 'home' })
  }, [resetTo])

  useEffect(() => {
    if (sharedResult || !pendingPlaylistId || authLoading) return

    if (!user) {
      setPtBusy(false)
      resetTo({ name: 'auth' })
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
        resetTo({ name: 'playlistLobby', payload })
      })
      .catch((err) => {
        if (cancelled) return
        clearPlaylistTournamentFromUrl()
        setPendingPlaylistId(null)
        setPtError(
          err instanceof Error ? err.message : 'Could not open playlist tournament',
        )
        resetTo({ name: 'home' })
      })
      .finally(() => {
        if (!cancelled) setPtBusy(false)
      })

    return () => {
      cancelled = true
    }
  }, [authLoading, pendingPlaylistId, resetTo, sharedResult, user])

  const dismissShared = useCallback(() => {
    clearSharedResultFromUrl()
    setSharedResult(null)
    resetTo({ name: 'home' })
  }, [resetTo])

  const goAuth = useCallback(() => {
    navigate({ name: 'auth' })
  }, [navigate])

  const goHistory = useCallback(() => {
    navigate({ name: 'history' })
  }, [navigate])

  const goCommunity = useCallback(() => {
    navigate({ name: 'community' })
  }, [navigate])

  const goProfile = useCallback(
    (userId: string) => {
      navigate({ name: 'profile', userId })
    },
    [navigate],
  )

  const goOwnProfile = useCallback(() => {
    if (!user) return
    navigate({ name: 'profile', userId: user.id })
  }, [navigate, user])

  const onReady = useCallback(
    (payload: TournamentPayload) => {
      navigate({ name: 'match', payload })
    },
    [navigate],
  )

  const onPlaylistReady = useCallback(
    (payload: TournamentPayload) => {
      navigate({ name: 'playlistLobby', payload })
    },
    [navigate],
  )

  const onPlayPlaylist = useCallback(() => {
    const prev = screenRef.current
    if (prev.name !== 'playlistLobby') return
    navigate({ name: 'match', payload: prev.payload })
  }, [navigate])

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
      goHome()
      return
    }
    goBack()
  }, [goBack, goHome, pendingPlaylistId])

  const onSignedIn = useCallback(() => {
    if (pendingPlaylistId) return
    goBack()
  }, [goBack, pendingPlaylistId])

  const onChampion = useCallback((track: Track) => {
    const prev = screenRef.current
    if (prev.name !== 'match') return
    // Replace match with champion so Back from profile still works,
    // but quitting the flow via "New artist" clears history.
    replaceScreen({ name: 'champion', payload: prev.payload, track })
  }, [replaceScreen])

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
    body = <History onBack={goBack} />
  } else if (screen.name === 'community') {
    body = (
      <Community
        onBack={goBack}
        onOpenProfile={goProfile}
        onOpenTournament={onPlaylistReady}
        onSignIn={goAuth}
      />
    )
  } else if (screen.name === 'profile') {
    body = <ProfilePage userId={screen.userId} onBack={goBack} />
  } else if (screen.name === 'playlistLobby') {
    body = (
      <PlaylistLobby
        payload={screen.payload}
        onPlay={onPlayPlaylist}
        onBack={goBack}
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
        onQuit={goBack}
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
