import { useCallback, useState } from 'react'
import { Champion } from './pages/Champion'
import { Home } from './pages/Home'
import { Match } from './pages/Match'
import type { TournamentPayload, Track } from './lib/types'

type Screen =
  | { name: 'home' }
  | { name: 'match'; payload: TournamentPayload }
  | { name: 'champion'; payload: TournamentPayload; track: Track }

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  const onReady = useCallback((payload: TournamentPayload) => {
    setScreen({ name: 'match', payload })
  }, [])

  const onChampion = useCallback(
    (track: Track) => {
      setScreen((prev) => {
        if (prev.name !== 'match') return prev
        return { name: 'champion', payload: prev.payload, track }
      })
    },
    [],
  )

  if (screen.name === 'home') {
    return <Home onReady={onReady} />
  }

  if (screen.name === 'match') {
    return (
      <Match
        artist={screen.payload.artist}
        tracks={screen.payload.tracks}
        onChampion={onChampion}
        onQuit={() => setScreen({ name: 'home' })}
      />
    )
  }

  return (
    <Champion
      artist={screen.payload.artist}
      track={screen.track}
      onReplay={() => setScreen({ name: 'match', payload: screen.payload })}
      onNewArtist={() => setScreen({ name: 'home' })}
    />
  )
}
