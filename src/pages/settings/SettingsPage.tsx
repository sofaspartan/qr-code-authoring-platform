import { ShieldAlert } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TabPanel, Tabs } from '@/components/ui/tabs'
import { useAuth } from '@/hooks/useAuth'
import { api, ApiError } from '@/services/api'
import type { UserPreferences } from '@/types'

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'security', label: 'Security' },
  { id: 'preferences', label: 'Preferences' },
] as const

type SettingsTab = (typeof TABS)[number]['id']

export function SettingsPage() {
  const { user, refresh, holdRecoveryCodes } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<SettingsTab>(params.get('recovery') ? 'security' : 'profile')
  const [firstName, setFirstName] = useState(user?.firstName || '')
  const [lastName, setLastName] = useState(user?.lastName || '')
  const [preferences, setPreferences] = useState<UserPreferences | null>(user?.preferences || null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [password, setPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (params.get('recovery')) setTab('security')
  }, [params])

  useEffect(() => {
    if (!user) return
    setFirstName(user.firstName)
    setLastName(user.lastName)
    setPreferences(user.preferences)
  }, [user])

  useEffect(() => {
    void (async () => {
      try {
        const account = await api.getAccount()
        setRemaining(account.recovery.remaining)
      } catch {
        setRemaining(null)
      }
    })()
  }, [])

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.updateProfile({ firstName, lastName })
      await refresh()
      setMessage('Profile saved')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save profile')
    } finally {
      setBusy(false)
    }
  }

  async function savePreferences(e: FormEvent) {
    e.preventDefault()
    if (!preferences) return
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.updateProfile({ preferences })
      await refresh()
      setMessage('Preferences saved')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save preferences')
    } finally {
      setBusy(false)
    }
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await api.changePassword({ currentPassword, newPassword, confirmPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setMessage('Password updated')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change password')
    } finally {
      setBusy(false)
    }
  }

  async function onRegenerate(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const result = await api.regenerateRecoveryCodes(password)
      holdRecoveryCodes(result.recoveryCodes)
      navigate('/recovery-codes')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create recovery codes')
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Profile, password, and the recovery codes used instead of email reset.
        </p>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <TabPanel active={tab === 'profile'}>
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>
              {user?.email}
              {user?.createdAt
                ? ` · joined ${new Date(user.createdAt).toLocaleDateString()}`
                : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void saveProfile(e)}>
              <div className="space-y-1.5">
                <Label htmlFor="firstName">First name</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Last name</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={busy}>
                  Save profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </TabPanel>

      <TabPanel active={tab === 'security'} className="space-y-4">
        {!user?.recoveryCodesAcknowledged && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Recovery codes are the only way back in if you forget your password. Generate a set
              and save it before leaving. Older codes stop working when you generate a new set.
            </p>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Recovery codes</CardTitle>
            <CardDescription>
              {remaining === null
                ? 'One-time codes stored with your account.'
                : `${remaining} unused ${remaining === 1 ? 'code' : 'codes'} on this account.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={(e) => void onRegenerate(e)}>
              <div className="space-y-1.5">
                <Label htmlFor="recovery-password">Current password</Label>
                <Input
                  id="recovery-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={busy}>
                {busy ? 'Working…' : 'Generate and show codes'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Password</CardTitle>
            <CardDescription>Use at least 8 characters with a letter and a number.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={(e) => void onChangePassword(e)}>
              <div className="space-y-1.5">
                <Label htmlFor="current-password">Current password</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirm password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
              <Button type="submit" variant="outline" disabled={busy}>
                Update password
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabPanel>

      <TabPanel active={tab === 'preferences'}>
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>Defaults for dates and new downloads.</CardDescription>
          </CardHeader>
          <CardContent>
            {preferences && (
              <form className="space-y-4" onSubmit={(e) => void savePreferences(e)}>
                <div className="space-y-1.5">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input
                    id="timezone"
                    value={preferences.timezone}
                    onChange={(e) =>
                      setPreferences({ ...preferences, timezone: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="date-format">Date format</Label>
                  <Input
                    id="date-format"
                    value={preferences.dateFormat}
                    onChange={(e) =>
                      setPreferences({ ...preferences, dateFormat: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="export-format">Default export</Label>
                  <select
                    id="export-format"
                    className="flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    value={preferences.defaultExportFormat}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        defaultExportFormat: e.target.value as UserPreferences['defaultExportFormat'],
                      })
                    }
                  >
                    {(['png', 'svg', 'jpg', 'pdf'] as const).map((format) => (
                      <option key={format} value={format}>
                        {format.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <Button type="submit" disabled={busy}>
                  Save preferences
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </TabPanel>
    </div>
  )
}
