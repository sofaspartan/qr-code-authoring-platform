import {
  Activity,
  FolderKanban,
  Plus,
  QrCode,
  ScanLine,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRPreview } from '@/components/qr/QRPreview'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { publicQrUrl } from '@/lib/qr-public-url'
import { api } from '@/services/api'
import type { QRCodeRecord } from '@/types'

export function DashboardPage() {
  const { user } = useAuth()
  const [qrCodes, setQrCodes] = useState<QRCodeRecord[]>([])
  const [totals, setTotals] = useState({ totalScans: 0, uniqueScans: 0, qrCount: 0 })
  const [loading, setLoading] = useState(true)
  const [folderCount, setFolderCount] = useState(0)

  useEffect(() => {
    void (async () => {
      try {
        const [list, summary, folders] = await Promise.all([
          api.listQrCodes(),
          api.getAccountAnalytics(),
          api.listFolders(),
        ])
        setQrCodes(list.items)
        setTotals(summary.summary)
        setFolderCount(folders.items.length)
      } catch {
        // keep zeros on failure
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const recent = qrCodes.slice(0, 4)

  const stats = [
    { label: 'Total QR codes', value: String(totals.qrCount), icon: QrCode },
    { label: 'Total scans', value: String(totals.totalScans), icon: ScanLine },
    { label: 'Unique scans', value: String(totals.uniqueScans), icon: Users },
    { label: 'Folders', value: String(folderCount), icon: FolderKanban },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            Welcome, {user?.firstName}
          </h1>
          <p className="mt-1 text-[var(--text-muted)]">
            Create branded dynamic QR codes and track every scan.
          </p>
        </div>
        <Link to="/app/qr-codes/new">
          <Button>
            <Plus className="h-4 w-4" />
            Quick create
          </Button>
        </Link>
      </div>

      {user && !user.recoveryCodesAcknowledged && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-medium">Save your recovery codes</p>
          <p className="mt-1 text-amber-900">
            They were not shown when this account was opened. Generate a set from Account so a
            forgotten password can be reset.
          </p>
          <Link to="/app/settings?recovery=1" className="mt-2 inline-block font-medium underline">
            Open account security
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-[var(--text-muted)]">
                {label}
              </CardTitle>
              <Icon className="h-4 w-4 text-[var(--text-subtle)]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold tracking-tight">
                {loading ? '—' : value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent QR codes</CardTitle>
              <CardDescription>Your latest dynamic codes</CardDescription>
            </div>
            <Link to="/app/qr-codes">
              <Button variant="outline" size="sm">
                View all
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border)] px-6 py-10 text-center">
                <QrCode className="mb-3 h-8 w-8 text-[var(--text-subtle)]" />
                <div className="font-medium">No QR codes yet</div>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Create a website QR with custom colors, patterns, logo, and CTA.
                </p>
                <Link to="/app/qr-codes/new" className="mt-4">
                  <Button size="sm">Create QR code</Button>
                </Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {recent.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/app/qr-codes/${item.id}`}
                      className="flex items-center gap-3 rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--surface-muted)]/50"
                    >
                      <div className="shrink-0 rounded-md border border-[var(--border)] bg-white p-1">
                        <QRPreview
                          data={publicQrUrl(item.shortCode)}
                          design={item.design}
                          size={56}
                          compact
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{item.name}</div>
                        <div className="truncate text-xs text-[var(--text-muted)]">
                          /q/{item.shortCode}
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Account-wide scan totals</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border)] px-6 py-10 text-center">
              <Activity className="mb-3 h-8 w-8 text-[var(--text-subtle)]" />
              <div className="font-medium">
                {totals.totalScans === 0 ? 'No scans yet' : `${totals.totalScans} scans recorded`}
              </div>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Open a QR detail page for per-code history, or visit Analytics.
              </p>
              <Link to="/app/analytics" className="mt-4">
                <Button variant="outline" size="sm">
                  View analytics
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
