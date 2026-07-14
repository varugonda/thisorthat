import type { SharedResult } from '../lib/shareResult'

type Props = {
  result: SharedResult
  onPlay: () => void
}

export function SharedResultPage({ result, onPlay }: Props) {
  return (
    <section className="shared">
      <div className="shared__glow" aria-hidden="true" />
      <p className="shared__eyebrow">Chune or Tune</p>
      <h1 className="shared__title">Results</h1>

      <p className="shared__summary">
        Someone compared top tracks for <strong>{result.artistName}</strong>
      </p>

      <div className="shared__art">
        {result.albumArt ? (
          <img src={result.albumArt} alt="" />
        ) : (
          <div className="shared__placeholder" />
        )}
      </div>

      <p className="shared__winner-label">Their champion</p>
      <h2 className="shared__track">{result.trackName}</h2>
      <p className="shared__artist">{result.artistName}</p>

      <div className="shared__actions">
        <a
          className="shared__spotify"
          href={result.spotifyUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open in Spotify
        </a>
        <button type="button" className="shared__btn" onClick={onPlay}>
          Play Chune or Tune
        </button>
      </div>
    </section>
  )
}
