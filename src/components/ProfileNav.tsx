import { useAuth } from '../lib/auth'

type Props = {
  onOpenProfile: () => void
}

/** Floating profile control shown on every screen while signed in. */
export function ProfileNav({ onOpenProfile }: Props) {
  const { user, configured, loading } = useAuth()

  if (!configured || loading || !user) return null

  return (
    <button type="button" className="profile-nav" onClick={onOpenProfile}>
      Profile
    </button>
  )
}
