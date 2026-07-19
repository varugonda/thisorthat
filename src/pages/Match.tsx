import { useEffect, useMemo, useRef, useState } from 'react'
import { useDesktopHover } from '../hooks/useDesktopHover'
import { usePreviewPlayer } from '../hooks/usePreviewPlayer'
import { useTrackPreviews } from '../hooks/useTrackPreviews'
import { useAuth } from '../lib/auth'
import { newTournamentId, saveMatchChoice } from '../lib/choices'
import { MAX_TOURNAMENT_TRACKS } from '../lib/tournament'
import type { TournamentPayload, Track } from '../lib/types'
import {
  createTournament,
  getCurrentMatchup,
  pickWinner,
  progressLabel,
  type TournamentState,
} from '../lib/tournament'

type Props = {
  payload: TournamentPayload
  initialTournament?: TournamentState
  onTournamentChange?: (tournament: TournamentState) => void
  onChampion: (track: Track) => void
  onQuit: () => void
}

function choiceContext(payload: TournamentPayload) {
  if (payload.mode === 'playlist' && payload.playlist) {
    return {
      id: `playlist:${payload.playlist.id}`,
      name: payload.playlist.name,
    }
  }
  return {
    id: payload.artist!.id,
    name: payload.artist!.name,
  }
}

export function Match({
  payload,
  initialTournament,
  onTournamentChange,
  onChampion,
  onQuit,
}: Props) {
  const [state, setState] = useState<TournamentState>(
    () =>
      initialTournament ??
      createTournament(
        payload.tracks,
        payload.mode === 'artist' ? { maxTracks: MAX_TOURNAMENT_TRACKS } : undefined,
      ),
  )
  const tournamentIdRef = useRef(newTournamentId())
  const context = useMemo(() => choiceContext(payload), [payload])
  const { user } = useAuth()
  const { playingId, volume, setVolume, play, pause, toggle, stop } =
    usePreviewPlayer()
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
  const upcomingTracks = useMemo(
    () => (state.champion ? [] : state.queue),
    [state.champion, state.queue],
  )
  const { getState, retry } = useTrackPreviews(
    payload.title,
    activeTracks,
    upcomingTracks,
  )

  function choose(track: Track) {
    const current = getCurrentMatchup(state)
    if (!current) return

    const matchIndex = state.matchIndex
    const left = current.left
    const right = current.right

    void saveMatchChoice({
      tournamentId: tournamentIdRef.current,
      context,
      matchIndex,
      left,
      right,
      chosen: track,
    }).catch(() => {})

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
      <header
        className={`match__header${user ? ' match__header--with-profile' : ''}`}
      >
        <button type="button" className="match__back" onClick={onQuit}>
          ← {payload.title}
        </button>
        <p className="match__progress">{progressLabel(state)}</p>
      </header>

      <div className="match__volume">
        <label className="match__volume-label" htmlFor="match-volume">
          Volume
        </label>
        <input
          id="match-volume"
          className="match__volume-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(volume * 100)}
          onChange={(e) => setVolume(Number(e.target.value) / 100)}
          aria-valuetext={`${Math.round(volume * 100)}%`}
        />
        <span className="match__volume-value" aria-hidden="true">
          {Math.round(volume * 100)}%
        </span>
      </div>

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
      {track.artistName && (
        <p className="track-side__artist">{track.artistName}</p>
      )}
      <button type="button" className="track-side__pick" onClick={onChoose}>
        {label}
      </button>
    </article>
  )
}
