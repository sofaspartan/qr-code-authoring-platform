import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useState, type ChangeEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { api, ApiError } from '@/services/api'
import type { Asset } from '@/types'

export function AssetsPage() {
  const [items, setItems] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function load() {
    const { items: next } = await api.listAssets()
    setItems(next)
  }

  useEffect(() => {
    void (async () => {
      try {
        await load()
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not load assets')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  function onUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Upload an image')
      return
    }
    if (file.size > 400_000) {
      setError('Images must be under 400KB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setBusy(true)
      setError(null)
      void api
        .createAsset({ name: file.name.replace(/\.[^.]+$/, ''), dataUrl: String(reader.result) })
        .then(() => load())
        .catch((err: unknown) => {
          setError(err instanceof ApiError ? err.message : 'Upload failed')
        })
        .finally(() => setBusy(false))
    }
    reader.readAsDataURL(file)
  }

  async function remove(asset: Asset) {
    if (!confirm(`Delete “${asset.name}”?`)) return
    setBusy(true)
    try {
      await api.deleteAsset(asset.id)
      setItems((prev) => prev.filter((item) => item.id !== asset.id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete asset')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Asset library</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Logos you can drop into any QR code from the Logo tab.
          </p>
        </div>
        <label className="inline-flex cursor-pointer">
          <input type="file" accept="image/*" className="hidden" onChange={onUpload} />
          <span className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white">
            <ImagePlus className="h-4 w-4" />
            {busy ? 'Uploading…' : 'Upload image'}
          </span>
        </label>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && <p className="text-sm text-[var(--text-muted)]">Loading assets…</p>}

      {!loading && items.length === 0 && (
        <Card>
          <CardContent className="py-16 text-center text-sm text-[var(--text-muted)]">
            No logos yet. Upload a PNG, JPG, or SVG under 400KB.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((asset) => (
          <Card key={asset.id}>
            <CardContent className="flex items-center gap-3 p-4">
              {asset.dataUrl ? (
                <img
                  src={asset.dataUrl}
                  alt=""
                  className="h-16 w-16 rounded-md border border-[var(--border)] bg-white object-contain"
                />
              ) : (
                <div className="h-16 w-16 rounded-md bg-[var(--surface-muted)]" />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{asset.name}</div>
                <p className="text-xs text-[var(--text-subtle)]">{asset.mimeType}</p>
              </div>
              <Button
                variant="outline"
                size="icon"
                aria-label={`Delete ${asset.name}`}
                disabled={busy}
                onClick={() => void remove(asset)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
