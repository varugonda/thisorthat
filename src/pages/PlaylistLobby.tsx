import { useCallback, useState } from 'react'
import type { TournamentPayload } from '../lib/types'
import {
  buildPlaylistTournamentUrl,
  createSharedPlaylistTournament,
} from '../lib/playlistTournaments'

type Props = {
  payload: TournamentPayload
  onPlay: () => void
  onBack: () => void
  onSharedId?: (id: string) => void
}

async function copyText(text: string) {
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

export function PlaylistLobby({ payload, onPlay, onBack, onSharedId }: Props) {
  const [shareStatus, setShareStatus] = useState<
    'idle' | 'sharing' | 'shared' | 'copied' | 'error'
  >('idle')
  const [error, setError] = useState<string | null>(null)
  const trackCount = payload.tracks.length

  const onShare = useCallback(async () => {
    if (!payload.playlist) return
    setShareStatus('sharing')
    setError(null)
    try {
      let id = payload.sharedId
      if (!id) {
        id = await createSharedPlaylistTournament({
          playlist: payload.playlist,
          tracks: payload.tracks,
        })
        onSharedId?.(id)
      }
      const url = buildPlaylistTournamentUrl(id)
      const text = `Play “${payload.title}” as a Chune or Tune tournament (${trackCount} tracks)`
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'Chune or Tune', text, url })
        setShareStatus('shared')
        return
      }
      await copyText(`${text}\n${url}`)
      setShareStatus('copied')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setShareStatus('idle')
        return
      }
      setShareStatus('error')
      setError(err instanceof Error ? err.message : 'Could not share tournament')
    }
  }, [onSharedId, payload, trackCount])

  const shareLabel =
    shareStatus === 'sharing'
      ? 'Preparing…'
      : shareStatus === 'copied'
        ? 'Link copied!'
        : shareStatus === 'shared'
          ? 'Shared!'
          : shareStatus === 'error'
            ? 'Share failed'
            : 'Share tournament'

  return (
    <section className="lobby">
      <div className="lobby__content">
        <button type="button" className="lobby__back" onClick={onBack}>
          ← Back
        </button>
        <p className="lobby__eyebrow">Playlist tournament</p>
        <h1 className="lobby__title">{payload.title}</h1>
        <p className="lobby__tagline">
          {trackCount} songs · king of the hill · shareable with signed-in friends
        </p>

        {payload.image && (
          <div className="lobby__art">
            <img src={payload.image} alt="" />
          </div>
        )}

        {error && <p className="lobby__error">{error}</p>}

        <div className="lobby__actions">
          <button type="button" className="lobby__btn lobby__btn--primary" onClick={onPlay}>
            Play
          </button>
          <button
            type="button"
            className="lobby__btn"
            onClick={() => void onShare()}
            disabled={shareStatus === 'sharing'}
          >
            {shareLabel}
          </button>
        </div>
      </div>
    </section>
  )
}
