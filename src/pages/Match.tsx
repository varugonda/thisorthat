import { useEffect, useMemo, useRef, useState } from 'react'
import { useDesktopHover } from '../hooks/useDesktopHover'
import { usePreviewPlayer } from '../hooks/usePreviewPlayer'
import { useTrackPreviews } from '../hooks/useTrackPreviews'
import { newTournamentId, saveMatchChoice } from '../lib/choices'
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
  initialTournament?: TournamentState
  onTournamentChange?: (tournament: TournamentState) => void
  onChampion: (track: Track) => void
  onQuit: () => void
}

export function Match({
  artist,
  tracks,
  initialTournament,
  onTournamentChange,
  onChampion,
  onQuit,
}: Props) {
  const [state, setState] = useState<TournamentState>(
    () => initialTournament ?? createTournament(tracks),
  )
  const tournamentIdRef = useRef(newTournamentId())
  const { playingId, play, pause, toggle, stop } = usePreviewPlayer()
  const desktopHover = useDesktopHover()
  const [animKey, setAnimKey] = useState(0)

  useEffect(() => {
    onTournamentChange?.(state)
  }, [state, onTournamentChange])

  const matchup = getCurrentMatchup(state)
  const activeTracks = useMemo(() => {
    if (state.champion) return []
    return [state.incumbent, state.challenger]
  }, [state.champion, state.incumbent, state.challenger])
  // Prefetch the rest of the queue while the current matchup plays.
  const upcomingTracks = useMemo(
    () => (state.champion ? [] : state.queue),
    [state.champion, state.queue],
  )
  const { getState, retry } = useTrackPreviews(
    artist.name,
    activeTracks,
    upcomingTracks,
  )

  function choose(track: Track) {
    const current = getCurrentMatchup(state)
    if (!current) return

    const matchIndex = state.matchIndex
    const left = current.left
    const right = current.right

    // Fire-and-forget; do not block the match UX.
    void saveMatchChoice({
      tournamentId: tournamentIdRef.current,
      artist,
      matchIndex,
      left,
      right,
      chosen: track,
    }).catch(() => {
      // Storage is best-effort until we surface errors in UI.
    })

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
          onRetry={() => retry(left)}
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
          onRetry={() => retry(right)}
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
  onRetry: () => void
  onHoverStart: () => void
  onHoverEnd: () => void
  onChoose: () => void
}

function playLabel(
  status: SideProps['previewStatus'],
  playing: boolean,
): string {
  if (status === 'loading' || status === 'idle') return 'Loading…'
  if (status === 'error') return 'Tap to retry'
  if (status === 'missing') return 'No preview'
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
  onRetry,
  onHoverStart,
  onHoverEnd,
  onChoose,
}: SideProps) {
  const canPlay = previewStatus === 'ready'
  const canRetry = previewStatus === 'error'

  return (
    <article className={`track-side track-side--${side}`}>
      <button
        type="button"
        className="track-side__art"
        onClick={() => {
          if (canRetry) {
            onRetry()
            return
          }
          onPlay()
        }}
        onMouseEnter={() => {
          if (desktopHover && canPlay) onHoverStart()
        }}
        onMouseLeave={() => {
          if (desktopHover) onHoverEnd()
        }}
        disabled={!canPlay && !canRetry}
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
