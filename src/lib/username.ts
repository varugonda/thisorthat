/** Synthetic email domain — Supabase Auth requires an email; users only see usernames. */
export const USERNAME_EMAIL_DOMAIN = 'users.thisorthat.app'

const USERNAME_RE = /^[a-z0-9_]{3,24}$/

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase()
}

export function validateUsername(raw: string): string | null {
  const username = normalizeUsername(raw)
  if (!USERNAME_RE.test(username)) {
    return 'Username must be 3–24 characters: letters, numbers, or underscores.'
  }
  return null
}

export function usernameToEmail(raw: string): string {
  return `${normalizeUsername(raw)}@${USERNAME_EMAIL_DOMAIN}`
}
