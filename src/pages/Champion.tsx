import type { Artist, Track } from '../lib/types'

type Props = {
  artist: Artist
  track: Track
  onReplay: () => void
  onNewArtist: () => void
}

export function Champion({ artist, track, onReplay, onNewArtist }: Props) {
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
        <a
          className="champion__spotify"
          href={track.spotifyUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open in Spotify
        </a>
        <button type="button" className="champion__btn" onClick={onReplay}>
          Play again
        </button>
        <button type="button" className="champion__btn champion__btn--ghost" onClick={onNewArtist}>
          New artist
        </button>
      </div>
    </section>
  )
}
