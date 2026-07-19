import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../lib/auth'
import { fetchArtistPickers, type ArtistPicker } from '../lib/profiles'
import {
  fetchArtistLeaderboard,
  saveChampionship,
  type LeaderboardEntry,
} from '../lib/results'
import type { TournamentPayload, Track } from '../lib/types'
import { buildSharedResultUrl } from '../lib/shareResult'

type Props = {
  payload: TournamentPayload
  track: Track
  onNewArtist: () => void
  onSignIn: () => void
  onOpenProfile: (userId: string) => void
}

function shareCopy(payload: TournamentPayload, track: Track) {
  if (payload.mode === 'playlist') {
    return `I compared songs from “${payload.title}” on Chune or Tune — my champion is ${track.name}`
  }
  return `I compared ${payload.title}'s top tracks on Chune or Tune — my champion is ${track.name}`
}

async function copyShareText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }

  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  document.body.removeChild(area)
}

export function Champion({
  payload,
  track,
  onNewArtist,
  onSignIn,
  onOpenProfile,
}: Props) {
  const { user, configured } = useAuth()
  const isArtist = payload.mode === 'artist' && payload.artist
  const [shareStatus, setShareStatus] = useState<'idle' | 'shared' | 'copied' | 'error'>(
    'idle',
  )
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [pickers, setPickers] = useState<ArtistPicker[]>([])
  const [boardStatus, setBoardStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    'idle',
  )

  const pickersByTrack = useMemo(() => {
    const map = new Map<string, ArtistPicker[]>()
    for (const picker of pickers) {
      const list = map.get(picker.trackId) ?? []
      list.push(picker)
      map.set(picker.trackId, list)
    }
    return map
  }, [pickers])

  const loadLeaderboard = useCallback(async () => {
    if (!payload.artist) return
    setBoardStatus('loading')
    try {
      const [rows, nextPickers] = await Promise.all([
        fetchArtistLeaderboard(payload.artist.id),
        fetchArtistPickers(payload.artist.id),
      ])
      setLeaderboard(rows.slice(0, 5))
      setPickers(nextPickers)
      setBoardStatus('ready')
    } catch {
      setBoardStatus('error')
    }
  }, [payload.artist])

  useEffect(() => {
    if (!user) {
      setLeaderboard([])
      setBoardStatus('idle')
      setSaveStatus('idle')
      return
    }

    let cancelled = false
    setSaveStatus('saving')
    void (async () => {
      try {
        const context =
          payload.mode === 'playlist' && payload.playlist
            ? {
                id: `playlist:${payload.playlist.id}`,
                name: payload.playlist.name,
              }
            : {
                id: payload.artist!.id,
                name: payload.artist!.name,
              }
        await saveChampionship({ context, track })
        if (cancelled) return
        setSaveStatus('saved')
        if (isArtist) await loadLeaderboard()
        else setBoardStatus('idle')
      } catch {
        if (cancelled) return
        setSaveStatus('error')
        if (isArtist) await loadLeaderboard()
      }
    })()

    return () => {
      cancelled = true
    }
  }, [user, payload, track, isArtist, loadLeaderboard])

  const onShare = useCallback(async () => {
    const text = shareCopy(payload, track)
    const url = buildSharedResultUrl({
      artistName: payload.title,
      trackName: track.name,
      spotifyUrl: track.spotifyUrl,
      albumArt: track.albumArt,
    })
    const sharePayload: ShareData = {
      title: 'Chune or Tune',
      text,
      url,
    }

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(sharePayload)
        setShareStatus('shared')
        return
      }

      await copyShareText(`${text}\n${url}`)
      setShareStatus('copied')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      try {
        await copyShareText(`${text}\n${url}`)
        setShareStatus('copied')
      } catch {
        setShareStatus('error')
      }
    }
  }, [payload, track])

  const shareLabel =
    shareStatus === 'copied'
      ? 'Copied!'
      : shareStatus === 'shared'
        ? 'Shared!'
        : shareStatus === 'error'
          ? 'Share failed'
          : 'Share results'

  return (
    <section className="champion">
      <div className="champion__glow" aria-hidden="true" />
      <p className="champion__eyebrow">{payload.title}</p>
      <h1 className="champion__title">Champion</h1>

      <div className="champion__art">
        {track.albumArt ? (
          <img src={track.albumArt} alt="" />
        ) : (
          <div className="champion__placeholder" />
        )}
      </div>

      <h2 className="champion__track">{track.name}</h2>
      {track.artistName && <p className="champion__artist">{track.artistName}</p>}

      {user && saveStatus === 'saving' && (
        <p className="champion__save-status">Saving your pick…</p>
      )}
      {user && saveStatus === 'saved' && (
        <p className="champion__save-status">Saved to your results</p>
      )}
      {user && saveStatus === 'error' && (
        <p className="champion__save-status champion__save-status--error">
          Couldn’t save this result
        </p>
      )}

      {configured && !user && (
        <button type="button" className="champion__cta" onClick={onSignIn}>
          Sign in to save results &amp; see community picks
        </button>
      )}

      {user && isArtist && (
        <div className="champion__board">
          <h3 className="champion__board-title">Community tops</h3>
          {boardStatus === 'loading' && (
            <p className="champion__board-status">Loading…</p>
          )}
          {boardStatus === 'error' && (
            <p className="champion__board-status">Couldn’t load community picks</p>
          )}
          {boardStatus === 'ready' && leaderboard.length === 0 && (
            <p className="champion__board-status">You’re the first pick for this artist.</p>
          )}
          {boardStatus === 'ready' && leaderboard.length > 0 && (
            <ol className="champion__board-list">
              {leaderboard.map((entry) => {
                const trackPickers = (pickersByTrack.get(entry.trackId) ?? []).slice(0, 4)
                return (
                  <li key={entry.trackId} className="champion__board-row">
                    <span className="champion__board-art">
                      {entry.albumArt ? (
                        <img src={entry.albumArt} alt="" />
                      ) : (
                        <span className="champion__board-placeholder" />
                      )}
                    </span>
                    <span className="champion__board-meta">
                      <span className="champion__board-track">{entry.trackName}</span>
                      <span className="champion__board-count">
                        {entry.pickCount} {entry.pickCount === 1 ? 'pick' : 'picks'}
                      </span>
                      {trackPickers.length > 0 && (
                        <span className="champion__board-pickers">
                          {trackPickers.map((picker, index) => (
                            <span key={picker.userId}>
                              {index > 0 && ', '}
                              <button
                                type="button"
                                className="champion__board-user"
                                onClick={() => onOpenProfile(picker.userId)}
                              >
                                {picker.displayName}
                              </button>
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      )}

      <div className="champion__actions">
        <button
          type="button"
          className="champion__btn champion__btn--share"
          onClick={() => void onShare()}
        >
          {shareLabel}
        </button>
        <a
          className="champion__spotify"
          href={track.spotifyUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open in Spotify
        </a>
        <button type="button" className="champion__btn champion__btn--ghost" onClick={onNewArtist}>
          {payload.mode === 'playlist' ? 'Back home' : 'New artist'}
        </button>
      </div>
    </section>
  )
}
