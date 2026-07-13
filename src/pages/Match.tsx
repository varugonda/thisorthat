import { useMemo, useState } from 'react'
import { useDesktopHover } from '../hooks/useDesktopHover'
import { usePreviewPlayer } from '../hooks/usePreviewPlayer'
import { useTrackPreviews } from '../hooks/useTrackPreviews'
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
  const { playingId, play, pause, toggle, stop } = usePreviewPlayer()
  const desktopHover = useDesktopHover()
  const [animKey, setAnimKey] = useState(0)

  const matchup = getCurrentMatchup(state)
  const activeTracks = useMemo(() => {
    if (state.champion) return []
    return [state.incumbent, state.challenger]
  }, [state.champion, state.incumbent, state.challenger])
  const { getState } = useTrackPreviews(artist.name, activeTracks)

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
  const leftPreview = getState(left)
  const rightPreview = getState(right)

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
          previewStatus={leftPreview.status}
          desktopHover={desktopHover}
          onPlay={() => void toggle(left.id, leftPreview.url)}
          onHoverStart={() => void play(left.id, leftPreview.url)}
          onHoverEnd={() => {
            if (playingId === left.id) pause()
          }}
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
          previewStatus={rightPreview.status}
          desktopHover={desktopHover}
          onPlay={() => void toggle(right.id, rightPreview.url)}
          onHoverStart={() => void play(right.id, rightPreview.url)}
          onHoverEnd={() => {
            if (playingId === right.id) pause()
          }}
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
  previewStatus: 'idle' | 'loading' | 'ready' | 'missing' | 'error'
  desktopHover: boolean
  onPlay: () => void
  onHoverStart: () => void
  onHoverEnd: () => void
  onChoose: () => void
}

function playLabel(
  status: SideProps['previewStatus'],
  playing: boolean,
): string {
  if (status === 'loading' || status === 'idle') return 'Loading…'
  if (status === 'missing' || status === 'error') return 'No preview'
  return playing ? 'Pause' : 'Play'
}

function TrackSide({
  label,
  track,
  side,
  playing,
  previewStatus,
  desktopHover,
  onPlay,
  onHoverStart,
  onHoverEnd,
  onChoose,
}: SideProps) {
  const canPlay = previewStatus === 'ready'

  return (
    <article className={`track-side track-side--${side}`}>
      <button
        type="button"
        className="track-side__art"
        onClick={onPlay}
        onMouseEnter={() => {
          if (desktopHover && canPlay) onHoverStart()
        }}
        onMouseLeave={() => {
          if (desktopHover) onHoverEnd()
        }}
        disabled={!canPlay}
        aria-label={`Preview ${track.name}`}
      >
        {track.albumArt ? (
          <img src={track.albumArt} alt="" />
        ) : (
          <div className="track-side__placeholder" />
        )}
        <span className={`track-side__play ${playing ? 'is-playing' : ''}`}>
          {playLabel(previewStatus, playing)}
        </span>
      </button>
      <h2 className="track-side__title">{track.name}</h2>
      <button type="button" className="track-side__pick" onClick={onChoose}>
        {label}
      </button>
    </article>
  )
}
