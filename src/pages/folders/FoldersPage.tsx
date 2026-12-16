import { FolderKanban } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api, ApiError } from '@/services/api'
import type { Folder, QRCodeRecord } from '@/types'

const COLORS = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2']

export function FoldersPage() {
  const [folders, setFolders] = useState<Folder[]>([])
  const [codes, setCodes] = useState<QRCodeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [busy, setBusy] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  async function load() {
    const [folderRes, qrRes] = await Promise.all([api.listFolders(), api.listQrCodes()])
    setFolders(folderRes.items)
    setCodes(qrRes.items)
  }

  useEffect(() => {
    void (async () => {
      try {
        await load()
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not load folders')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const qr of codes) {
      if (!qr.folderId) continue
      map.set(qr.folderId, (map.get(qr.folderId) || 0) + 1)
    }
    return map
  }, [codes])

  const unfiled = codes.filter((qr) => !qr.folderId).length

  async function create(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.createFolder({
        name: name.trim(),
        description: description.trim() || undefined,
        color,
      })
      setName('')
      setDescription('')
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create folder')
    } finally {
      setBusy(false)
    }
  }

  async function remove(folder: Folder) {
    if (!confirm(`Delete “${folder.name}”? Codes in it stay in your library.`)) return
    setBusy(true)
    try {
      await api.deleteFolder(folder.id)
      setFolders((prev) => prev.filter((item) => item.id !== folder.id))
      setCodes((prev) =>
        prev.map((qr) => (qr.folderId === folder.id ? { ...qr, folderId: undefined } : qr)),
      )
      if (openId === folder.id) setOpenId(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete folder')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Folders & campaigns</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Group QR codes by campaign. {unfiled} {unfiled === 1 ? 'code is' : 'codes are'} not in a
          folder yet.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <CardContent className="p-4">
          <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto_auto] md:items-end" onSubmit={(e) => void create(e)}>
            <div className="space-y-1.5">
              <Label htmlFor="folder-name">Name</Label>
              <Input
                id="folder-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Spring campaign"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="folder-description">Description</Label>
              <Input
                id="folder-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Posters and table tents"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex h-10 items-center gap-1.5">
                {COLORS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={swatch}
                    className="h-6 w-6 rounded-full border-2"
                    style={{
                      background: swatch,
                      borderColor: color === swatch ? '#0f172a' : 'transparent',
                    }}
                    onClick={() => setColor(swatch)}
                  />
                ))}
              </div>
            </div>
            <Button type="submit" disabled={busy}>
              Add folder
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading && <p className="text-sm text-[var(--text-muted)]">Loading folders…</p>}

      {!loading && folders.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <FolderKanban className="mb-3 h-8 w-8 text-[var(--text-subtle)]" />
            <p className="font-medium">No folders yet</p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Create a campaign folder, then assign codes from each QR’s destination tab.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {folders.map((folder) => {
          const members = codes.filter((qr) => qr.folderId === folder.id)
          const open = openId === folder.id
          return (
            <Card key={folder.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      className="mt-1 h-3 w-3 shrink-0 rounded-full"
                      style={{ background: folder.color || '#2563eb' }}
                    />
                    <div>
                      <div className="font-medium">{folder.name}</div>
                      {folder.description && (
                        <p className="text-sm text-[var(--text-muted)]">{folder.description}</p>
                      )}
                      <p className="mt-1 text-xs text-[var(--text-subtle)]">
                        {counts.get(folder.id) || 0} QR {(counts.get(folder.id) || 0) === 1 ? 'code' : 'codes'}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => void remove(folder)}>
                    Delete
                  </Button>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setOpenId(open ? null : folder.id)}>
                  {open ? 'Hide codes' : 'Show codes'}
                </Button>
                {open && (
                  <ul className="space-y-1 text-sm">
                    {members.length === 0 && (
                      <li className="text-[var(--text-muted)]">No codes in this folder.</li>
                    )}
                    {members.map((qr) => (
                      <li key={qr.id}>
                        <Link className="text-[var(--accent)] hover:underline" to={`/app/qr-codes/${qr.id}`}>
                          {qr.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
