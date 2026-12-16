import { Check, Copy, Download, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { appHome, useAuth } from '@/hooks/useAuth'
import { clearStashedRecoveryCodes, readStashedRecoveryCodes } from '@/lib/recovery-codes'
import { api, ApiError } from '@/services/api'

export function RecoveryCodesPage() {
  const { user, loading, recoveryCodes, clearRecoveryCodes, refresh } = useAuth()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const codes = recoveryCodes ?? readStashedRecoveryCodes() ?? []

  if (!loading && !user) return <Navigate to="/register" replace />
  if (!loading && user && codes.length === 0) return <Navigate to={appHome(user)} replace />

  async function copyCodes() {
    await navigator.clipboard.writeText(codes.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function downloadCodes() {
    const blob = new Blob(
      [
        'Qraft recovery codes\n',
        `Account: ${user?.email}\n`,
        'Store these securely. Each code works once.\n\n',
        codes.join('\n'),
        '\n',
      ],
      { type: 'text/plain' },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'qraft-recovery-codes.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function continueToApp() {
    if (!confirmed || saving) return
    setSaving(true)
    setError(null)
    try {
      await api.acknowledgeRecoveryCodes()
      clearStashedRecoveryCodes()
      clearRecoveryCodes()
      await refresh()
      navigate('/app')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save confirmation')
      setSaving(false)
    }
  }

  return (
    <AuthLayout
      title="Save your recovery codes"
      subtitle="These codes replace email password reset. You will not see them again."
    >
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Without these codes, a forgotten password cannot be recovered. Download or copy them
          before continuing.
        </p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3 font-mono text-sm tracking-wide">
        {codes.map((code) => (
          <div key={code} className="rounded bg-[var(--surface)] px-2 py-1.5 text-center">
            {code}
          </div>
        ))}
      </div>

      <div className="mb-4 flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={() => void copyCodes()}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button type="button" variant="outline" className="flex-1" onClick={downloadCodes}>
          <Download className="h-4 w-4" />
          Download
        </Button>
      </div>

      <label className="mb-4 flex items-start gap-2 text-sm text-[var(--text-muted)]">
        <input
          type="checkbox"
          className="mt-0.5 rounded border-[var(--border)]"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        I have saved these recovery codes in a secure place
      </label>

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <Button className="w-full" disabled={!confirmed || saving} onClick={() => void continueToApp()}>
        {saving ? 'Saving…' : 'Continue to dashboard'}
      </Button>
    </AuthLayout>
  )
}
