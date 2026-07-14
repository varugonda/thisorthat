import { useEffect, useState } from 'react'
import { listRecentCommunityPicks, type CommunityPick } from '../lib/profiles'

type Props = {
  onBack: () => void
  onOpenProfile: (userId: string) => void
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function Community({ onBack, onOpenProfile }: Props) {
  const [picks, setPicks] = useState<CommunityPick[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError(null)
      try {
        const rows = await listRecentCommunityPicks()
        if (!cancelled) setPicks(rows)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load community')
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
    <section className="community">
      <div className="community__content">
        <button type="button" className="community__back" onClick={onBack}>
          ← Back
        </button>
        <p className="community__eyebrow">Community</p>
        <h1 className="community__title">Recent picks</h1>
        <p className="community__tagline">
          See what others crowned — tap a player to open their profile.
        </p>

        {loading && <p className="community__status">Loading…</p>}
        {error && <p className="community__error">{error}</p>}
        {!loading && !error && picks.length === 0 && (
          <p className="community__status">
            No community picks yet. Be the first to crown a champion.
          </p>
        )}

        {picks.length > 0 && (
          <ul className="community-list">
            {picks.map((pick) => (
              <li key={`${pick.userId}-${pick.artistId}-${pick.updatedAt}`}>
                <button
                  type="button"
                  className="community-row"
                  onClick={() => onOpenProfile(pick.userId)}
                >
                  <span className="community-row__art">
                    {pick.albumArt ? (
                      <img src={pick.albumArt} alt="" />
                    ) : (
                      <span className="community-row__placeholder" />
                    )}
                  </span>
                  <span className="community-row__meta">
                    <span className="community-row__user">{pick.displayName}</span>
                    <span className="community-row__track">
                      {pick.trackName}
                      <span className="community-row__sep"> · </span>
                      {pick.artistName}
                    </span>
                    <span className="community-row__date">
                      {formatDate(pick.updatedAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
