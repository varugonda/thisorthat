import { useCallback, useState } from 'react'
import type { Artist, Track } from '../lib/types'
import { buildSharedResultUrl } from '../lib/shareResult'

type Props = {
  artist: Artist
  track: Track
  onNewArtist: () => void
}

function shareCopy(artist: Artist, track: Track) {
  return `I compared ${artist.name}'s top tracks on Chune or Tune — my champion is ${track.name}`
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

export function Champion({ artist, track, onNewArtist }: Props) {
  const [shareStatus, setShareStatus] = useState<'idle' | 'shared' | 'copied' | 'error'>(
    'idle',
  )

  const onShare = useCallback(async () => {
    const text = shareCopy(artist, track)
    const url = buildSharedResultUrl({
      artistName: artist.name,
      trackName: track.name,
      spotifyUrl: track.spotifyUrl,
      albumArt: track.albumArt,
    })
    const payload: ShareData = {
      title: 'Chune or Tune',
      text,
      url,
    }

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(payload)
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
  }, [artist, track])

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
      <p className="champion__eyebrow">{artist.name}</p>
      <h1 className="champion__title">Champion</h1>

      <div className="champion__art">
        {track.albumArt ? (
          <img src={track.albumArt} alt="" />
        ) : (
          <div className="champion__placeholder" />
        )}
      </div>

      <h2 className="champion__track">{track.name}</h2>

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
          New artist
        </button>
      </div>
    </section>
  )
}
