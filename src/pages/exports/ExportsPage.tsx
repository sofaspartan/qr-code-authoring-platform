import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { exportQr } from '@/lib/qr-export'
import { publicQrUrl } from '@/lib/qr-public-url'
import { api, ApiError } from '@/services/api'
import type { ExportRecord, QRCodeRecord } from '@/types'

export function ExportsPage() {
  const [items, setItems] = useState<ExportRecord[]>([])
  const [codes, setCodes] = useState<QRCodeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const [exportsRes, qrRes] = await Promise.all([api.listExports(), api.listQrCodes()])
        setItems(exportsRes.items)
        setCodes(qrRes.items)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not load exports')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  async function again(record: ExportRecord) {
    const qr = codes.find((item) => item.id === record.qrCodeId)
    if (!qr) {
      setError('That QR code is no longer in your library')
      return
    }
    const format = record.format as 'png' | 'svg' | 'jpg' | 'pdf'
    setBusyId(record.id)
    setError(null)
    try {
      await exportQr({
        data: publicQrUrl(qr.shortCode),
        design: qr.design,
        format,
        filename: record.fileName,
        qrCodeId: qr.id,
      })
      const { items: next } = await api.listExports()
      setItems(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Exports</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Downloads from your QR codes. Run one again to get a fresh file with the current design.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && <p className="text-sm text-[var(--text-muted)]">Loading exports…</p>}

      {!loading && items.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <Download className="mb-3 h-8 w-8 text-[var(--text-subtle)]" />
            <p className="font-medium">No exports yet</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--text-muted)]">
              Open a QR code and download PNG, SVG, JPG, or PDF. Each download shows up here.
            </p>
            <Link to="/app/qr-codes" className="mt-4">
              <Button variant="outline">Go to QR codes</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {items.length > 0 && (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">File</th>
                  <th className="px-4 py-3 font-medium">QR code</th>
                  <th className="px-4 py-3 font-medium">When</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {items.map((record) => {
                  const qr = codes.find((item) => item.id === record.qrCodeId)
                  return (
                    <tr key={record.id} className="border-t border-[var(--border)]">
                      <td className="px-4 py-3">
                        <div className="font-medium">{record.fileName}</div>
                        <div className="text-xs uppercase text-[var(--text-subtle)]">
                          {record.format}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {qr ? (
                          <Link className="text-[var(--accent)] hover:underline" to={`/app/qr-codes/${qr.id}`}>
                            {qr.name}
                          </Link>
                        ) : (
                          <span className="text-[var(--text-subtle)]">Removed</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-muted)]">
                        {new Date(record.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!qr || busyId === record.id}
                          onClick={() => void again(record)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          {busyId === record.id ? '…' : 'Download again'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
