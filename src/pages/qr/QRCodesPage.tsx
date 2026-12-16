import {
  Copy,
  CopyPlus,
  ExternalLink,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { QRPreview } from '@/components/qr/QRPreview'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DropdownItem, DropdownMenu, DropdownSeparator } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { publicQrUrl } from '@/lib/qr-public-url'
import { api, ApiError } from '@/services/api'
import type { QRCodeRecord } from '@/types'

export function QRCodesPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<QRCodeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'archived'>('all')
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const { items: list } = await api.listQrCodes()
        setItems(list)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load QR codes')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (!query.trim()) return true
      const q = query.toLowerCase()
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortCode.toLowerCase().includes(q) ||
        String(item.destination.url || '')
          .toLowerCase()
          .includes(q)
      )
    })
  }, [items, query, statusFilter])

  async function duplicate(id: string) {
    setBusyId(id)
    try {
      const { qr } = await api.duplicateQrCode(id)
      setItems((prev) => [qr, ...prev])
      navigate(`/app/qr-codes/${qr.id}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Duplicate failed')
    } finally {
      setBusyId(null)
    }
  }

  async function togglePause(item: QRCodeRecord) {
    setBusyId(item.id)
    try {
      const status = item.status === 'paused' ? 'active' : 'paused'
      const { qr } = await api.updateQrCode(item.id, { status })
      setItems((prev) => prev.map((row) => (row.id === qr.id ? qr : row)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update status')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(item: QRCodeRecord) {
    if (!confirm(`Delete “${item.name}”? Scans will stop resolving.`)) return
    setBusyId(item.id)
    try {
      await api.deleteQrCode(item.id)
      setItems((prev) => prev.filter((row) => row.id !== item.id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed')
    } finally {
      setBusyId(null)
    }
  }

  async function copyUrl(item: QRCodeRecord) {
    try {
      await navigator.clipboard.writeText(publicQrUrl(item.shortCode))
    } catch {
      setError('Could not copy URL')
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">QR Codes</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Manage dynamic codes. Destination changes never alter the public URL.
          </p>
        </div>
        <Link to="/app/qr-codes/new">
          <Button>
            <Plus className="h-4 w-4" />
            Create QR
          </Button>
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
          <Input
            className="pl-9"
            placeholder="Search by name, short code, or URL"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <p className="font-medium">No QR codes yet</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--text-muted)]">
              Create a dynamic website QR with colors, patterns, logo, and CTA sticker.
            </p>
            <Link to="/app/qr-codes/new" className="mt-4">
              <Button>
                <Plus className="h-4 w-4" />
                Create your first QR
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const publicUrl = publicQrUrl(item.shortCode)
          const paused = item.status === 'paused'
          const busy = busyId === item.id

          return (
            <Card key={item.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex justify-center rounded-lg bg-[var(--surface-muted)]/60 p-3">
                  <QRPreview
                    data={publicUrl}
                    design={item.design}
                    size={140}
                    compact
                  />
                </div>
                <div>
                  <Link
                    to={`/app/qr-codes/${item.id}`}
                    className="font-medium hover:text-[var(--accent)]"
                  >
                    {item.name}
                  </Link>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {String(item.destination.url || '')}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-[var(--text-subtle)]">
                    <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 capitalize">
                      {item.status}
                    </span>
                    <span className="font-mono">/q/{item.shortCode}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link to={`/app/qr-codes/${item.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      Manage
                    </Button>
                  </Link>
                  <DropdownMenu
                    trigger={
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label="More actions"
                        disabled={busy}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    }
                  >
                    <DropdownItem onClick={() => void copyUrl(item)}>
                      <Copy className="h-3.5 w-3.5" />
                      Copy URL
                    </DropdownItem>
                    <DropdownItem
                      onClick={() => window.open(publicUrl, '_blank', 'noopener,noreferrer')}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open
                    </DropdownItem>
                    <DropdownItem disabled={busy} onClick={() => void togglePause(item)}>
                      {paused ? (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          Resume
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          Pause
                        </>
                      )}
                    </DropdownItem>
                    <DropdownItem disabled={busy} onClick={() => void duplicate(item.id)}>
                      <CopyPlus className="h-3.5 w-3.5" />
                      Duplicate
                    </DropdownItem>
                    <DropdownSeparator />
                    <DropdownItem danger disabled={busy} onClick={() => void remove(item)}>
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </DropdownItem>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
