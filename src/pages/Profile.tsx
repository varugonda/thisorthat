import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import {
  getProfile,
  listUserPicks,
  updateDisplayName,
  validateDisplayName,
  type Profile,
  type UserPick,
} from '../lib/profiles'

type Props = {
  userId: string
  onBack: () => void
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function ProfilePage({ userId, onBack }: Props) {
  const { user } = useAuth()
  const isOwn = user?.id === userId

  const [profile, setProfile] = useState<Profile | null>(null)
  const [picks, setPicks] = useState<UserPick[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [editing, setEditing] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>(
    'idle',
  )
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError(null)
      setEditing(false)
      setSaveStatus('idle')
      setSaveError(null)
      try {
        const [nextProfile, nextPicks] = await Promise.all([
          getProfile(userId),
          listUserPicks(userId),
        ])
        if (cancelled) return
        if (!nextProfile) {
          setProfile(null)
          setPicks([])
          setError('Profile not found')
        } else {
          setProfile(nextProfile)
          setNameDraft(nextProfile.displayName)
          setPicks(nextPicks)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load profile')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [userId])

  async function onSaveName(e: FormEvent) {
    e.preventDefault()
    if (!isOwn) return
    const invalid = validateDisplayName(nameDraft)
    if (invalid) {
      setSaveStatus('error')
      setSaveError(invalid)
      return
    }
    setSaveStatus('saving')
    setSaveError(null)
    try {
      const updated = await updateDisplayName(nameDraft)
      setProfile(updated)
      setNameDraft(updated.displayName)
      setEditing(false)
      setSaveStatus('saved')
    } catch (err) {
      setSaveStatus('error')
      setSaveError(err instanceof Error ? err.message : 'Could not save name')
    }
  }

  return (
    <section className="profile">
      <div className="profile__content">
        <button type="button" className="profile__back" onClick={onBack}>
          ← Back
        </button>
        <p className="profile__eyebrow">{isOwn ? 'Your profile' : 'Player'}</p>

        {loading && <p className="profile__status">Loading…</p>}
        {error && <p className="profile__error">{error}</p>}

        {!loading && profile && (
          <>
            {isOwn && editing ? (
              <form className="profile__edit" onSubmit={(e) => void onSaveName(e)}>
                <label className="sr-only" htmlFor="profile-display-name">
                  Display name
                </label>
                <input
                  id="profile-display-name"
                  className="profile__input"
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={32}
                  autoComplete="nickname"
                  disabled={saveStatus === 'saving'}
                  required
                />
                <div className="profile__edit-actions">
                  <button
                    type="submit"
                    className="profile__btn profile__btn--primary"
                    disabled={saveStatus === 'saving'}
                  >
                    {saveStatus === 'saving' ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    className="profile__btn"
                    disabled={saveStatus === 'saving'}
                    onClick={() => {
                      setEditing(false)
                      setNameDraft(profile.displayName)
                      setSaveStatus('idle')
                      setSaveError(null)
                    }}
                  >
                    Cancel
                  </button>
                </div>
                {saveError && <p className="profile__error">{saveError}</p>}
              </form>
            ) : (
              <div className="profile__header">
                <h1 className="profile__title">{profile.displayName}</h1>
                {isOwn && (
                  <button
                    type="button"
                    className="profile__edit-link"
                    onClick={() => {
                      setEditing(true)
                      setSaveStatus('idle')
                      setSaveError(null)
                    }}
                  >
                    Edit name
                  </button>
                )}
              </div>
            )}

            {isOwn && !editing && saveStatus === 'saved' && (
              <p className="profile__status">Name updated</p>
            )}

            <p className="profile__meta">Joined {formatDate(profile.createdAt)}</p>

            <h2 className="profile__section-title">Current picks</h2>
            {picks.length === 0 ? (
              <p className="profile__status">
                {isOwn
                  ? 'No picks yet. Crown a champion to start your profile.'
                  : 'No public picks yet.'}
              </p>
            ) : (
              <ul className="profile-list">
                {picks.map((pick) => (
                  <li key={`${pick.artistId}-${pick.trackId}`}>
                    {pick.spotifyUrl ? (
                      <a
                        className="profile-row"
                        href={pick.spotifyUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <PickRowBody pick={pick} />
                      </a>
                    ) : (
                      <div className="profile-row">
                        <PickRowBody pick={pick} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  )
}

function PickRowBody({ pick }: { pick: UserPick }) {
  return (
    <>
      <span className="profile-row__art">
        {pick.albumArt ? (
          <img src={pick.albumArt} alt="" />
        ) : (
          <span className="profile-row__placeholder" />
        )}
      </span>
      <span className="profile-row__meta">
        <span className="profile-row__track">{pick.trackName}</span>
        <span className="profile-row__artist">{pick.artistName}</span>
      </span>
    </>
  )
}
