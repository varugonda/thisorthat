import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import {
  fetchSharedPlaylistTournament,
  listRecentPlaylistTournaments,
  type CommunityPlaylistTournament,
} from '../lib/playlistTournaments'
import {
  listRecentCommunityPicks,
  listRecentPlaylistPicks,
  type CommunityPick,
} from '../lib/profiles'
import type { TournamentPayload } from '../lib/types'

type Props = {
  onBack: () => void
  onOpenProfile: (userId: string) => void
  onOpenTournament: (payload: TournamentPayload) => void
  onSignIn: () => void
}

type Tab = 'picks' | 'tournaments'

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

export function Community({
  onBack,
  onOpenProfile,
  onOpenTournament,
  onSignIn,
}: Props) {
  const { user, loading: authLoading } = useAuth()
  const [tab, setTab] = useState<Tab>('picks')

  const [picks, setPicks] = useState<CommunityPick[]>([])
  const [picksLoading, setPicksLoading] = useState(true)
  const [picksError, setPicksError] = useState<string | null>(null)

  const [playlistPicks, setPlaylistPicks] = useState<CommunityPick[]>([])
  const [playlistPicksLoading, setPlaylistPicksLoading] = useState(true)
  const [playlistPicksError, setPlaylistPicksError] = useState<string | null>(
    null,
  )

  const [tournaments, setTournaments] = useState<CommunityPlaylistTournament[]>(
    [],
  )
  const [tournamentsLoading, setTournamentsLoading] = useState(false)
  const [tournamentsError, setTournamentsError] = useState<string | null>(null)
  const [openingId, setOpeningId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setPicksLoading(true)
      setPicksError(null)
      try {
        const rows = await listRecentCommunityPicks()
        if (!cancelled) setPicks(rows)
      } catch (err) {
        if (!cancelled) {
          setPicksError(
            err instanceof Error ? err.message : 'Could not load recent picks',
          )
        }
      } finally {
        if (!cancelled) setPicksLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setPlaylistPicksLoading(true)
      setPlaylistPicksError(null)
      try {
        const rows = await listRecentPlaylistPicks()
        if (!cancelled) setPlaylistPicks(rows)
      } catch (err) {
        if (!cancelled) {
          setPlaylistPicksError(
            err instanceof Error
              ? err.message
              : 'Could not load playlist crowns',
          )
        }
      } finally {
        if (!cancelled) setPlaylistPicksLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (authLoading) return

    if (!user) {
      setTournaments([])
      setTournamentsLoading(false)
      setTournamentsError(null)
      return
    }

    let cancelled = false
    void (async () => {
      setTournamentsLoading(true)
      setTournamentsError(null)
      try {
        const rows = await listRecentPlaylistTournaments()
        if (!cancelled) setTournaments(rows)
      } catch (err) {
        if (!cancelled) {
          setTournamentsError(
            err instanceof Error
              ? err.message
              : 'Could not load playlist tournaments',
          )
        }
      } finally {
        if (!cancelled) setTournamentsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authLoading, user])

  async function openTournament(id: string) {
    if (openingId) return
    setOpeningId(id)
    setTournamentsError(null)
    try {
      const payload = await fetchSharedPlaylistTournament(id)
      onOpenTournament(payload)
    } catch (err) {
      setTournamentsError(
        err instanceof Error ? err.message : 'Could not open tournament',
      )
      setOpeningId(null)
    }
  }

  return (
    <section className="community">
      <div className="community__content">
        <button type="button" className="community__back" onClick={onBack}>
          ← Back
        </button>
        <p className="community__eyebrow">Community</p>
        <h1 className="community__title">Community</h1>
        <p className="community__tagline">
          Browse recent crowns and play shared playlist tournaments.
        </p>

        <div className="community__tabs" role="tablist" aria-label="Community">
          <button
            type="button"
            role="tab"
            id="tab-picks"
            aria-selected={tab === 'picks'}
            aria-controls="panel-picks"
            className={`community__tab${tab === 'picks' ? ' community__tab--active' : ''}`}
            onClick={() => setTab('picks')}
          >
            Recent picks
          </button>
          <button
            type="button"
            role="tab"
            id="tab-tournaments"
            aria-selected={tab === 'tournaments'}
            aria-controls="panel-tournaments"
            className={`community__tab${tab === 'tournaments' ? ' community__tab--active' : ''}`}
            onClick={() => setTab('tournaments')}
          >
            Tournaments
          </button>
        </div>

        {tab === 'picks' && (
          <section
            className="community__panel"
            role="tabpanel"
            id="panel-picks"
            aria-labelledby="tab-picks"
          >
            <p className="community__section-tagline">
              Artist crowns from the community — tap a player to open their
              profile.
            </p>

            {picksLoading && <p className="community__status">Loading picks…</p>}
            {picksError && <p className="community__error">{picksError}</p>}
            {!picksLoading && !picksError && picks.length === 0 && (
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
                        <span className="community-row__user">
                          {pick.displayName}
                        </span>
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
          </section>
        )}

        {tab === 'tournaments' && (
          <section
            className="community__panel"
            role="tabpanel"
            id="panel-tournaments"
            aria-labelledby="tab-tournaments"
          >
            <div className="community__block">
              <h2 className="community__section-title">Play a bracket</h2>
              <p className="community__section-tagline">
                Shared playlist tournaments — tap one to play.
              </p>

              {!authLoading && !user && (
                <p className="community__status">
                  <button
                    type="button"
                    className="community__inline-link"
                    onClick={onSignIn}
                  >
                    Sign in
                  </button>{' '}
                  to browse and play shared playlist tournaments.
                </p>
              )}

              {user && tournamentsLoading && (
                <p className="community__status">Loading tournaments…</p>
              )}
              {user && tournamentsError && (
                <p className="community__error">{tournamentsError}</p>
              )}
              {user &&
                !tournamentsLoading &&
                !tournamentsError &&
                tournaments.length === 0 && (
                  <p className="community__status">
                    No shared playlist tournaments yet. Load a playlist on Home
                    and share it.
                  </p>
                )}

              {user && tournaments.length > 0 && (
                <ul className="community-list">
                  {tournaments.map((row) => (
                    <li key={row.id}>
                      <button
                        type="button"
                        className="community-row"
                        disabled={Boolean(openingId)}
                        onClick={() => void openTournament(row.id)}
                      >
                        <span className="community-row__art">
                          {row.playlistImage ? (
                            <img src={row.playlistImage} alt="" />
                          ) : (
                            <span className="community-row__placeholder" />
                          )}
                        </span>
                        <span className="community-row__meta">
                          <span className="community-row__user">
                            {row.playlistName}
                          </span>
                          <span className="community-row__track">
                            {openingId === row.id
                              ? 'Opening…'
                              : `Shared by ${row.creatorName}`}
                          </span>
                          <span className="community-row__date">
                            {formatDate(row.createdAt)}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="community__block">
              <h2 className="community__section-title">Recent crowns</h2>
              <p className="community__section-tagline">
                Champions from playlist tournaments — tap a player to open their
                profile.
              </p>

              {playlistPicksLoading && (
                <p className="community__status">Loading crowns…</p>
              )}
              {playlistPicksError && (
                <p className="community__error">{playlistPicksError}</p>
              )}
              {!playlistPicksLoading &&
                !playlistPicksError &&
                playlistPicks.length === 0 && (
                  <p className="community__status">
                    No playlist crowns yet. Finish a playlist tournament to show
                    up here.
                  </p>
                )}

              {playlistPicks.length > 0 && (
                <ul className="community-list">
                  {playlistPicks.map((pick) => (
                    <li
                      key={`${pick.userId}-${pick.artistId}-${pick.updatedAt}`}
                    >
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
                          <span className="community-row__user">
                            {pick.displayName}
                          </span>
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
        )}
      </div>
    </section>
  )
}
