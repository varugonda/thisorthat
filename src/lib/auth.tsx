import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './supabase'
import { normalizeUsername, usernameToEmail, validateUsername } from './username'

type AuthContextValue = {
  user: User | null
  session: Session | null
  loading: boolean
  configured: boolean
  signIn: (username: string, password: string) => Promise<void>
  signUp: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toAuthError(err: unknown): Error {
  if (err instanceof Error) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code: unknown }).code)
        : ''
    if (
      code === 'email_provider_disabled' ||
      /email signups are disabled/i.test(err.message)
    ) {
      return new Error(
        'Sign-ups are disabled in Supabase. Go to Authentication → Providers → Email, enable Email, and turn on “Allow new users to sign up”. Also turn off “Confirm email”.',
      )
    }
    if (/already registered|already been registered/i.test(err.message)) {
      return new Error('That username is taken')
    }
    if (/invalid login credentials/i.test(err.message)) {
      return new Error('Invalid username or password')
    }
    return err
  }
  return new Error('Authentication failed')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let cancelled = false

    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return
      setSession(data.session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setLoading(false)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (username: string, password: string) => {
    if (!supabase) {
      throw new Error('Supabase is not configured')
    }
    const invalid = validateUsername(username)
    if (invalid) throw new Error(invalid)

    const { data, error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(username),
      password,
    })
    if (error) throw toAuthError(error)
    if (!data.session) {
      throw new Error('Signed in, but no session was returned')
    }
    setSession(data.session)
  }, [])

  const signUp = useCallback(async (username: string, password: string) => {
    if (!supabase) {
      throw new Error('Supabase is not configured')
    }
    const invalid = validateUsername(username)
    if (invalid) throw new Error(invalid)

    const normalized = normalizeUsername(username)
    const { data, error } = await supabase.auth.signUp({
      email: usernameToEmail(normalized),
      password,
      options: {
        data: {
          username: normalized,
          full_name: normalized,
        },
      },
    })
    if (error) throw toAuthError(error)
    // Confirm email is disabled when a session is returned immediately.
    if (!data.session) {
      throw new Error(
        'Account created, but email confirmation is still required. In Supabase go to Authentication → Providers → Email and turn off “Confirm email”.',
      )
    }
    setSession(data.session)
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw toAuthError(error)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      configured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
    }),
    [session, loading, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
