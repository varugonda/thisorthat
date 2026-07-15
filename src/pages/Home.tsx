import { useEffect, useState, type FormEvent } from 'react'
import { searchArtists, startTournament } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Artist, TournamentPayload } from '../lib/types'

type Props = {
  onReady: (payload: TournamentPayload) => void
  onSignIn: () => void
  onHistory: () => void
  onProfile: () => void
  onCommunity: () => void
}

export function Home({
  onReady,
  onSignIn,
  onHistory,
  onProfile,
  onCommunity,
}: Props) {
  const { user, loading: authLoading, signOut, configured } = useAuth()
  const [query, setQuery] = useState('')
  const [artists, setArtists] = useState<Artist[]>([])
  const [searching, setSearching] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setArtists([])
      return
    }

    const handle = window.setTimeout(async () => {
      setSearching(true)
      setError(null)
      try {
        const results = await searchArtists(q)
        setArtists(results)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed')
        setArtists([])
      } finally {
        setSearching(false)
      }
    }, 320)

    return () => window.clearTimeout(handle)
  }, [query])

  async function chooseArtist(artist: Artist) {
    setLoadingId(artist.id)
    setError(null)
    try {
      const payload = await startTournament(artist.id)
      onReady(payload)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start tournament')
    } finally {
      setLoadingId(null)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (artists[0] && !loadingId) void chooseArtist(artists[0])
  }

  async function onSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign out')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <section className="home">
      <div className="home__atmosphere" aria-hidden="true" />
      <div className="home__content">
        {configured && (
          <div className="home__account">
            {authLoading ? (
              <span className="home__account-status">…</span>
            ) : user ? (
              <>
                <button type="button" className="home__account-link" onClick={onProfile}>
                  Profile
                </button>
                <button
                  type="button"
                  className="home__account-link"
                  onClick={onCommunity}
                >
                  Community
                </button>
                <button type="button" className="home__account-link" onClick={onHistory}>
                  My results
                </button>
                <button
                  type="button"
                  className="home__account-link"
                  onClick={() => void onSignOut()}
                  disabled={signingOut}
                >
                  {signingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </>
            ) : (
              <button type="button" className="home__account-link" onClick={onSignIn}>
                Sign in
              </button>
            )}
          </div>
        )}

        <p className="home__eyebrow">Spotify top tracks</p>
        <h1 className="home__brand">Chune or Tune</h1>
        <p className="home__tagline">
          Enter an artist. Crown their best track through head-to-head previews.
        </p>

        <form className="home__form" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="artist-search">
            Search artists
          </label>
          <input
            id="artist-search"
            className="home__input"
            type="search"
            autoComplete="off"
            placeholder="Search an artist…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={Boolean(loadingId)}
          />
        </form>

        {error && <p className="home__error">{error}</p>}
        {searching && <p className="home__status">Searching…</p>}

        {artists.length > 0 && (
          <ul className="artist-list">
            {artists.map((artist) => (
              <li key={artist.id}>
                <button
                  type="button"
                  className="artist-row"
                  onClick={() => void chooseArtist(artist)}
                  disabled={Boolean(loadingId)}
                >
                  <span className="artist-row__art">
                    {artist.image ? (
                      <img src={artist.image} alt="" />
                    ) : (
                      <span className="artist-row__placeholder" />
                    )}
                  </span>
                  <span className="artist-row__meta">
                    <span className="artist-row__name">{artist.name}</span>
                    {artist.genres && artist.genres.length > 0 && (
                      <span className="artist-row__genres">{artist.genres.join(' · ')}</span>
                    )}
                  </span>
                  <span className="artist-row__action">
                    {loadingId === artist.id ? 'Loading…' : 'Play'}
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
