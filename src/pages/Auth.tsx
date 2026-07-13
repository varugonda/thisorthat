import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { validateUsername } from '../lib/username'

type Props = {
  onBack: () => void
  onSignedIn: () => void
}

type Mode = 'signin' | 'signup'

export function AuthPage({ onBack, onSignedIn }: Props) {
  const { configured, signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<'idle' | 'working' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()

    const usernameError = validateUsername(username)
    if (usernameError) {
      setStatus('error')
      setError(usernameError)
      return
    }
    if (password.length < 6) {
      setStatus('error')
      setError('Password must be at least 6 characters')
      return
    }

    setStatus('working')
    setError(null)
    try {
      if (mode === 'signup') {
        await signUp(username, password)
      } else {
        await signIn(username, password)
      }
      onSignedIn()
    } catch (err) {
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Authentication failed')
    }
  }

  const busy = status === 'working'
  const usernameError = username.trim() ? validateUsername(username) : null
  const canSubmit = Boolean(
    !busy && !usernameError && username.trim().length >= 3 && password.length >= 6,
  )

  return (
    <section className="auth">
      <div className="auth__content">
        <button type="button" className="auth__back" onClick={onBack}>
          ← Back
        </button>
        <p className="auth__eyebrow">Account</p>
        <h1 className="auth__title">{mode === 'signup' ? 'Sign up' : 'Sign in'}</h1>
        <p className="auth__tagline">
          Save your champions and see what the community crowns for each artist.
        </p>

        {!configured ? (
          <p className="auth__error">
            Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
          </p>
        ) : (
          <>
            <div className="auth__tabs" role="tablist" aria-label="Auth mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={
                  mode === 'signin' ? 'auth__tab auth__tab--active' : 'auth__tab'
                }
                onClick={() => {
                  setMode('signin')
                  setError(null)
                  setStatus('idle')
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={
                  mode === 'signup' ? 'auth__tab auth__tab--active' : 'auth__tab'
                }
                onClick={() => {
                  setMode('signup')
                  setError(null)
                  setStatus('idle')
                }}
              >
                Sign up
              </button>
            </div>

            <form className="auth__form" noValidate onSubmit={(e) => void onSubmit(e)}>
              <label className="sr-only" htmlFor="auth-username">
                Username
              </label>
              <input
                id="auth-username"
                className="auth__input"
                type="text"
                name="username"
                autoComplete="username"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={busy}
                maxLength={24}
                required
              />
              <p className="auth__hint">3–24 characters: letters, numbers, or underscores</p>
              <label className="sr-only" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                className="auth__input"
                type="password"
                name="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                minLength={6}
                required
              />
              <button type="submit" className="auth__submit" disabled={!canSubmit}>
                {busy
                  ? mode === 'signup'
                    ? 'Creating account…'
                    : 'Signing in…'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Sign in'}
              </button>
            </form>
          </>
        )}

        {error && (
          <p className="auth__error" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}
