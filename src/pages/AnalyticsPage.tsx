import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/services/api'
import type { QRCodeRecord } from '@/types'

export function AnalyticsPage() {
  const [summary, setSummary] = useState({ totalScans: 0, uniqueScans: 0, qrCount: 0 })
  const [items, setItems] = useState<QRCodeRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void (async () => {
      try {
        const [s, list] = await Promise.all([api.getAccountAnalytics(), api.listQrCodes()])
        setSummary(s.summary)
        setItems(list.items)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Account overview. Open an individual QR for device breakdown and scan history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['QR codes', summary.qrCount],
          ['Total scans', summary.totalScans],
          ['Unique scans', summary.uniqueScans],
        ].map(([label, value]) => (
          <Card key={String(label)}>
            <CardHeader className="pb-2">
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-3xl">{loading ? '—' : value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>QR codes</CardTitle>
          <CardDescription>Drill into a code for detailed scan events.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.length === 0 && (
            <p className="text-sm text-[var(--text-muted)]">No QR codes yet.</p>
          )}
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2"
            >
              <div>
                <div className="font-medium">{item.name}</div>
                <div className="font-mono text-xs text-[var(--text-muted)]">/q/{item.shortCode}</div>
              </div>
              <Link to={`/app/qr-codes/${item.id}`}>
                <Button size="sm" variant="outline">
                  View
                </Button>
              </Link>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
