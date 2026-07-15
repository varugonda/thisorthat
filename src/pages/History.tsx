import { useEffect, useState } from 'react'
import { listMyResults, type SavedResult } from '../lib/results'

type Props = {
  onBack: () => void
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function History({ onBack }: Props) {
  const [results, setResults] = useState<SavedResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError(null)
      try {
        const rows = await listMyResults()
        if (!cancelled) setResults(rows)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load results')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="history">
      <div className="history__content">
        <button type="button" className="history__back" onClick={onBack}>
          ← Back
        </button>
        <p className="history__eyebrow">Account</p>
        <h1 className="history__title">My results</h1>
        <p className="history__tagline">Champions you’ve crowned in past tournaments.</p>

        {loading && <p className="history__status">Loading…</p>}
        {error && <p className="history__error">{error}</p>}
        {!loading && !error && results.length === 0 && (
          <p className="history__status">No saved results yet. Crown a champion to start.</p>
        )}

        {results.length > 0 && (
          <ul className="history-list">
            {results.map((result) => (
              <li key={result.id}>
                {result.spotifyUrl ? (
                  <a
                    className="history-row"
                    href={result.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <HistoryRowBody result={result} />
                  </a>
                ) : (
                  <div className="history-row">
                    <HistoryRowBody result={result} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function HistoryRowBody({ result }: { result: SavedResult }) {
  return (
    <>
      <span className="history-row__art">
        {result.albumArt ? (
          <img src={result.albumArt} alt="" />
        ) : (
          <span className="history-row__placeholder" />
        )}
      </span>
      <span className="history-row__meta">
        <span className="history-row__track">{result.trackName}</span>
        <span className="history-row__artist">{result.artistName}</span>
        <span className="history-row__date">{formatDate(result.createdAt)}</span>
      </span>
    </>
  )
}
