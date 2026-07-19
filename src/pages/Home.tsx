import { useEffect, useState, type FormEvent } from 'react'
import { loadPlaylistTournament, searchArtists, startTournament } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Artist, TournamentPayload } from '../lib/types'

type Props = {
  onReady: (payload: TournamentPayload) => void
  onPlaylistReady: (payload: TournamentPayload) => void
  onSignIn: () => void
  onHistory: () => void
  onProfile: () => void
  onCommunity: () => void
  playlistLinkError?: string | null
}

export function Home({
  onReady,
  onPlaylistReady,
  onSignIn,
  onHistory,
  onProfile,
  onCommunity,
  playlistLinkError = null,
}: Props) {
  const { user, loading: authLoading, signOut, configured } = useAuth()
  const [query, setQuery] = useState('')
  const [artists, setArtists] = useState<Artist[]>([])
  const [searching, setSearching] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [playlistUrl, setPlaylistUrl] = useState('')
  const [playlistLoading, setPlaylistLoading] = useState(false)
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
    if (artists[0] && !loadingId && !playlistLoading) void chooseArtist(artists[0])
  }

  async function onPlaylistSubmit(e: FormEvent) {
    e.preventDefault()
    const url = playlistUrl.trim()
    if (!url || playlistLoading || loadingId) return
    setPlaylistLoading(true)
    setError(null)
    try {
      const payload = await loadPlaylistTournament(url)
      onPlaylistReady(payload)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load playlist')
    } finally {
      setPlaylistLoading(false)
    }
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

  const busy = Boolean(loadingId) || playlistLoading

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
            disabled={busy}
          />
        </form>

        {user && (
          <form className="home__playlist" onSubmit={(e) => void onPlaylistSubmit(e)}>
            <p className="home__playlist-label">Or paste a public Spotify playlist</p>
            <div className="home__playlist-row">
              <label className="sr-only" htmlFor="playlist-url">
                Spotify playlist URL
              </label>
              <input
                id="playlist-url"
                className="home__input"
                type="url"
                autoComplete="off"
                placeholder="https://open.spotify.com/playlist/…"
                value={playlistUrl}
                onChange={(e) => setPlaylistUrl(e.target.value)}
                disabled={busy}
              />
              <button
                type="submit"
                className="home__playlist-submit"
                disabled={busy || !playlistUrl.trim()}
              >
                {playlistLoading ? 'Loading…' : 'Load'}
              </button>
            </div>
          </form>
        )}

        {(error || playlistLinkError) && (
          <p className="home__error">{error || playlistLinkError}</p>
        )}
        {searching && <p className="home__status">Searching…</p>}
        {playlistLoading && <p className="home__status">Loading playlist…</p>}

        {artists.length > 0 && (
          <ul className="artist-list">
            {artists.map((artist) => (
              <li key={artist.id}>
                <button
                  type="button"
                  className="artist-row"
                  onClick={() => void chooseArtist(artist)}
                  disabled={busy}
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
