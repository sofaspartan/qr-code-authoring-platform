import { BookmarkPlus, Palette, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRPreview } from '@/components/qr/QRPreview'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { api, ApiError } from '@/services/api'
import type { StyleTemplate } from '@/types'

const PREVIEW_DATA = 'https://qraft.app/style-preview'

export function StyleTemplatesPage() {
  const [items, setItems] = useState<StyleTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const { items: list } = await api.listStyleTemplates()
        setItems(list)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load styles')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  async function saveRename(id: string) {
    const trimmed = editName.trim()
    if (!trimmed) return
    setBusyId(id)
    try {
      const { template } = await api.updateStyleTemplate(id, { name: trimmed })
      setItems((prev) => prev.map((row) => (row.id === id ? template : row)))
      setEditingId(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Rename failed')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(id: string, name: string) {
    if (!confirm(`Delete style “${name}”?`)) return
    setBusyId(id)
    try {
      await api.deleteStyleTemplate(id)
      setItems((prev) => prev.filter((row) => row.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Style templates</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Full reusable looks — colors, modules, logo, CTA, and padding. Apply them when creating
            or editing any QR code.
          </p>
        </div>
        <Link to="/app/qr-codes/new">
          <Button>
            <BookmarkPlus className="h-4 w-4" />
            Create QR & save a style
          </Button>
        </Link>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]"
            />
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <Palette className="mb-3 h-8 w-8 text-[var(--text-subtle)]" />
            <p className="font-medium">No style templates yet</p>
            <p className="mt-1 max-w-sm text-sm text-[var(--text-muted)]">
              Open a QR code, tune the design, then use Save as style in the designer.
            </p>
            <Link to="/app/qr-codes" className="mt-4">
              <Button variant="outline">Go to QR codes</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const busy = busyId === item.id
          const editing = editingId === item.id
          return (
            <Card key={item.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex justify-center rounded-lg bg-[var(--surface-muted)]/60 p-3">
                  <QRPreview data={PREVIEW_DATA} design={item.design} size={140} compact />
                </div>
                {editing ? (
                  <div className="flex gap-2">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void saveRename(item.id)
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                      autoFocus
                    />
                    <Button
                      size="sm"
                      disabled={busy || !editName.trim()}
                      onClick={() => void saveRename(item.id)}
                    >
                      Save
                    </Button>
                  </div>
                ) : (
                  <div>
                    <div className="font-medium">{item.name}</div>
                    <p className="text-xs text-[var(--text-subtle)]">
                      Updated {new Date(item.updatedAt).toLocaleString()}
                    </p>
                  </div>
                )}
                <div className="flex gap-2">
                  <Link to="/app/qr-codes/new" className="flex-1" state={{ styleTemplateId: item.id }}>
                    <Button variant="outline" size="sm" className="w-full">
                      Use on new QR
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    aria-label="Rename"
                    onClick={() => {
                      setEditingId(item.id)
                      setEditName(item.name)
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    aria-label="Delete"
                    onClick={() => void remove(item.id, item.name)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
