import { useState } from 'react'
import { usePreviewPlayer } from '../hooks/usePreviewPlayer'
import type { Artist, Track } from '../lib/types'
import {
  createTournament,
  getCurrentMatchup,
  pickWinner,
  progressLabel,
  type TournamentState,
} from '../lib/tournament'

type Props = {
  artist: Artist
  tracks: Track[]
  onChampion: (track: Track) => void
  onQuit: () => void
}

export function Match({ artist, tracks, onChampion, onQuit }: Props) {
  const [state, setState] = useState<TournamentState>(() => createTournament(tracks))
  const { playingId, toggle, stop } = usePreviewPlayer()
  const [animKey, setAnimKey] = useState(0)

  const matchup = getCurrentMatchup(state)

  function choose(track: Track) {
    stop()
    setAnimKey((k) => k + 1)
    setState((prev) => {
      const next = pickWinner(prev, track)
      if (next.champion) {
        queueMicrotask(() => onChampion(next.champion!))
      }
      return next
    })
  }

  if (!matchup) {
    return null
  }

  const { left, right } = matchup

  return (
    <section className="match" key={animKey}>
      <header className="match__header">
        <button type="button" className="match__back" onClick={onQuit}>
          ← {artist.name}
        </button>
        <p className="match__progress">{progressLabel(state)}</p>
      </header>

      <div className="match__stage">
        <TrackSide
          label="This"
          track={left}
          side="left"
          playing={playingId === left.id}
          onPlay={() => void toggle(left.id, left.previewUrl)}
          onChoose={() => choose(left)}
        />
        <div className="match__vs" aria-hidden="true">
          <span>or</span>
        </div>
        <TrackSide
          label="That"
          track={right}
          side="right"
          playing={playingId === right.id}
          onPlay={() => void toggle(right.id, right.previewUrl)}
          onChoose={() => choose(right)}
        />
      </div>
    </section>
  )
}

type SideProps = {
  label: string
  track: Track
  side: 'left' | 'right'
  playing: boolean
  onPlay: () => void
  onChoose: () => void
}

function TrackSide({ label, track, side, playing, onPlay, onChoose }: SideProps) {
  return (
    <article className={`track-side track-side--${side}`}>
      <button type="button" className="track-side__art" onClick={onPlay} aria-label={`Preview ${track.name}`}>
        {track.albumArt ? (
          <img src={track.albumArt} alt="" />
        ) : (
          <div className="track-side__placeholder" />
        )}
        <span className={`track-side__play ${playing ? 'is-playing' : ''}`}>
          {track.previewUrl ? (playing ? 'Pause' : 'Play') : 'No preview'}
        </span>
      </button>
      <h2 className="track-side__title">{track.name}</h2>
      <button type="button" className="track-side__pick" onClick={onChoose}>
        {label}
      </button>
    </article>
  )
}
