import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Only the anon / publishable key belongs in the browser.
 * Reject service_role / secret keys so they never ship in the client bundle path.
 */
function isBrowserSafeAnonKey(key: string): boolean {
  const normalized = key.trim().toLowerCase()
  if (!normalized) return false
  // New Supabase secret key format
  if (normalized.startsWith('sb_secret_')) return false
  // Legacy JWT service_role keys decode to role "service_role"
  if (normalized.startsWith('eyj')) {
    try {
      const payload = JSON.parse(atob(normalized.split('.')[1] ?? '')) as {
        role?: string
      }
      if (payload.role === 'service_role') return false
    } catch {
      return false
    }
  }
  return true
}

const safeAnonKey =
  anonKey && isBrowserSafeAnonKey(anonKey) ? anonKey.trim() : undefined

if (import.meta.env.DEV && anonKey && !safeAnonKey) {
  console.error(
    '[supabase] VITE_SUPABASE_ANON_KEY looks like a secret/service_role key. ' +
      'Use the anon (public / publishable) key only. Secret keys must never ship to the browser.',
  )
}

export const isSupabaseConfigured = Boolean(url && safeAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, safeAnonKey!)
  : null
