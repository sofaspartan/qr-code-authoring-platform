import {
  ArrowLeft,
  Copy,
  Download,
  ExternalLink,
  Pause,
  Play,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { QRDesigner } from '@/components/qr/QRDesigner'
import { QRPreview } from '@/components/qr/QRPreview'
import { StyleTemplateControls } from '@/components/qr/StyleTemplateControls'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TabPanel, Tabs } from '@/components/ui/tabs'
import { exportQr } from '@/lib/qr-export'
import { publicQrUrl } from '@/lib/qr-public-url'
import { api, ApiError, type QrAnalytics } from '@/services/api'
import type { Folder, QRCodeRecord, QRDesign } from '@/types'

const EDIT_TABS = [
  { id: 'destination', label: 'Destination' },
  { id: 'colors', label: 'Colors' },
  { id: 'modules', label: 'Modules' },
  { id: 'logo', label: 'Logo' },
  { id: 'sticker', label: 'Sticker / CTA' },
  { id: 'exports', label: 'Exports' },
  { id: 'analytics', label: 'Scan analytics' },
] as const

type EditTab = (typeof EDIT_TABS)[number]['id']

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const AUTOSAVE_MS = 650

function sameDesign(a: QRDesign, b: QRDesign) {
  return JSON.stringify(a) === JSON.stringify(b)
}

function normalizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.toString()
  } catch {
    return null
  }
}

export function QRDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [qr, setQr] = useState<QRCodeRecord | null>(null)
  const [analytics, setAnalytics] = useState<QrAnalytics | null>(null)
  const [design, setDesign] = useState<QRDesign | null>(null)
  const [name, setName] = useState('')
  const [destinationUrl, setDestinationUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<string | null>(null)
  const [tab, setTab] = useState<EditTab>('destination')
  const [folders, setFolders] = useState<Folder[]>([])

  const ready = useRef(false)
  const saveSeq = useRef(0)
  const latestDesign = useRef<QRDesign | null>(null)
  const latestName = useRef('')
  const latestDestinationUrl = useRef('')
  latestDesign.current = design
  latestName.current = name
  latestDestinationUrl.current = destinationUrl

  useEffect(() => {
    ready.current = false
    setSaveStatus('idle')
    void (async () => {
      try {
        const [{ qr: record }, analyticsRes] = await Promise.all([
          api.getQrCode(id),
          api.getQrAnalytics(id),
        ])
        setQr(record)
        setDesign(record.design)
        setName(record.name)
        setDestinationUrl(String(record.destination.url || ''))
        setAnalytics(analyticsRes.analytics)
        requestAnimationFrame(() => {
          ready.current = true
        })
        void api.listFolders().then(({ items }) => setFolders(items)).catch(() => setFolders([]))
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load')
      } finally {
        setLoading(false)
      }
    })()
  }, [id])

  useEffect(() => {
    if (!qr || !design || !ready.current) return

    const nameDirty = name.trim() !== qr.name && name.trim().length > 0
    const normalizedDest = normalizeHttpUrl(destinationUrl)
    const storedDest = String(qr.destination.url || '')
    const destDirty = Boolean(normalizedDest) && normalizedDest !== storedDest
    const designDirty = !sameDesign(design, qr.design)

    if (!nameDirty && !destDirty && !designDirty) return

    setSaveStatus('saving')
    setError(null)
    const seq = ++saveSeq.current
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const payload: Parameters<typeof api.updateQrCode>[1] = {}
          if (nameDirty) payload.name = latestName.current.trim()
          const dest = normalizeHttpUrl(latestDestinationUrl.current)
          if (dest && dest !== String(qr.destination.url || '')) {
            payload.destinationUrl = dest
          }
          const localDesign = latestDesign.current
          if (localDesign && !sameDesign(localDesign, qr.design)) {
            payload.design = localDesign
          }
          if (Object.keys(payload).length === 0) {
            setSaveStatus('saved')
            return
          }

          const { qr: updated } = await api.updateQrCode(qr.id, payload)
          if (seq !== saveSeq.current) return

          setQr(updated)

          if (latestName.current.trim() === updated.name) {
            setName(updated.name)
          }
          const updatedDest = String(updated.destination.url || '')
          if (normalizeHttpUrl(latestDestinationUrl.current) === updatedDest) {
            setDestinationUrl(updatedDest)
          }
          if (latestDesign.current && sameDesign(latestDesign.current, updated.design)) {
            setDesign(updated.design)
          }

          const stillDirty =
            (latestName.current.trim() !== updated.name && latestName.current.trim().length > 0) ||
            Boolean(
              normalizeHttpUrl(latestDestinationUrl.current) &&
                normalizeHttpUrl(latestDestinationUrl.current) !== updatedDest,
            ) ||
            Boolean(
              latestDesign.current && !sameDesign(latestDesign.current, updated.design),
            )
          if (!stillDirty) setSaveStatus('saved')
        } catch (err) {
          if (seq !== saveSeq.current) return
          setSaveStatus('error')
          setError(err instanceof ApiError ? err.message : 'Auto-save failed')
        }
      })()
    }, AUTOSAVE_MS)

    return () => window.clearTimeout(timer)
  }, [design, name, destinationUrl, qr])

  async function togglePause() {
    if (!qr) return
    const status = qr.status === 'paused' ? 'active' : 'paused'
    setSaveStatus('saving')
    setError(null)
    try {
      const { qr: updated } = await api.updateQrCode(qr.id, { status })
      setQr(updated)
      setSaveStatus('saved')
    } catch (err) {
      setSaveStatus('error')
      setError(err instanceof ApiError ? err.message : 'Could not update status')
    }
  }

  async function remove() {
    if (!qr) return
    if (!confirm('Delete this QR code? Scans will stop resolving.')) return
    await api.deleteQrCode(qr.id)
    navigate('/app/qr-codes')
  }

  async function handleExport(format: 'png' | 'svg' | 'jpg' | 'pdf') {
    if (!qr || !design) return
    setExporting(format)
    try {
      await exportQr({
        data: publicQrUrl(qr.shortCode),
        design,
        format,
        filename: `${qr.name.replace(/\s+/g, '-').toLowerCase()}.${format}`,
        qrCodeId: qr.id,
      })
    } finally {
      setExporting(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
      </div>
    )
  }

  if (!qr || !design) {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <p className="text-[var(--text-muted)]">{error || 'QR code not found'}</p>
        <Link to="/app/qr-codes">
          <Button variant="outline">Back to list</Button>
        </Link>
      </div>
    )
  }

  const publicUrl = publicQrUrl(qr.shortCode)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Link to="/app/qr-codes">
            <Button variant="ghost" size="icon" aria-label="Back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{qr.name}</h1>
            <p className="mt-1 break-all font-mono text-sm text-[var(--text-muted)]">{publicUrl}</p>
            <p className="mt-1 text-xs capitalize text-[var(--text-subtle)]">Status: {qr.status}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void navigator.clipboard.writeText(publicUrl)}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy URL
          </Button>
          <a href={publicUrl} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Open
            </Button>
          </a>
          <Button variant="outline" size="sm" onClick={() => void togglePause()}>
            {qr.status === 'paused' ? (
              <>
                <Play className="h-3.5 w-3.5" /> Resume
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            )}
          </Button>
          <Button variant="outline" size="sm" onClick={() => void remove()}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardHeader className="space-y-4">
            <Tabs tabs={EDIT_TABS} value={tab} onChange={setTab} />
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>
                  {EDIT_TABS.find((t) => t.id === tab)?.label}
                </CardTitle>
                <CardDescription className="mt-1">
                  {tab === 'destination' &&
                    `Update where scanners go. The permanent /q/${qr.shortCode} URL stays the same. Changes save automatically.`}
                  {tab === 'colors' && 'Palette, plate shape, and quiet-zone padding. Changes save automatically.'}
                  {tab === 'modules' && 'Module pattern and eye style. Changes save automatically.'}
                  {tab === 'logo' && 'Optional center logo — upload, library, or icon. Changes save automatically.'}
                  {tab === 'sticker' && 'Tag or caption CTA under the code. Changes save automatically.'}
                  {tab === 'exports' && 'Download print-ready assets.'}
                  {tab === 'analytics' && 'Immutable scan events aggregated for this code.'}
                </CardDescription>
              </div>
              {(tab === 'destination' ||
                tab === 'colors' ||
                tab === 'modules' ||
                tab === 'logo' ||
                tab === 'sticker') && (
                <p
                  className={
                    saveStatus === 'error'
                      ? 'text-xs text-red-600'
                      : 'text-xs text-[var(--text-subtle)]'
                  }
                  aria-live="polite"
                >
                  {saveStatus === 'saving' && 'Saving…'}
                  {saveStatus === 'saved' && 'Saved'}
                  {saveStatus === 'error' && 'Save failed'}
                  {saveStatus === 'idle' && 'Auto-save on'}
                </p>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {(tab === 'colors' || tab === 'modules' || tab === 'logo' || tab === 'sticker') && (
              <StyleTemplateControls design={design} onApply={setDesign} />
            )}

            <TabPanel active={tab === 'destination'} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="folder">Folder / campaign</Label>
                <select
                  id="folder"
                  className="flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                  value={qr.folderId || ''}
                  onChange={(e) => {
                    const folderId = e.target.value || null
                    void api.updateQrCode(qr.id, { folderId }).then(({ qr: updated }) => setQr(updated))
                  }}
                >
                  <option value="">No folder</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dest">Website URL</Label>
                <Input
                  id="dest"
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                />
              </div>
            </TabPanel>

            <TabPanel active={tab === 'colors'}>
              <QRDesigner design={design} onChange={setDesign} section="colors" />
            </TabPanel>

            <TabPanel active={tab === 'modules'}>
              <QRDesigner design={design} onChange={setDesign} section="modules" />
            </TabPanel>

            <TabPanel active={tab === 'logo'}>
              <QRDesigner design={design} onChange={setDesign} section="logo" />
            </TabPanel>

            <TabPanel active={tab === 'sticker'}>
              <QRDesigner design={design} onChange={setDesign} section="sticker" />
            </TabPanel>

            <TabPanel active={tab === 'exports'} className="flex flex-wrap gap-2">
              {(['png', 'svg', 'jpg', 'pdf'] as const).map((format) => (
                <Button
                  key={format}
                  variant="outline"
                  disabled={Boolean(exporting)}
                  onClick={() => void handleExport(format)}
                >
                  <Download className="h-3.5 w-3.5" />
                  {exporting === format ? '…' : format.toUpperCase()}
                </Button>
              ))}
            </TabPanel>

            <TabPanel active={tab === 'analytics'}>
              {analytics ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ['Total', analytics.totalScans],
                      ['Unique', analytics.uniqueScans],
                      ['Returning', analytics.returningScans],
                      ['Last 7 days', analytics.last7Days],
                    ].map(([label, value]) => (
                      <div
                        key={String(label)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3"
                      >
                        <div className="text-xs text-[var(--text-muted)]">{label}</div>
                        <div className="text-2xl font-semibold">{value}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-[var(--text-subtle)]">
                    Bot scans filtered from unique counts: {analytics.botScans}
                  </div>
                  {analytics.recent.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="text-xs text-[var(--text-muted)]">
                          <tr>
                            <th className="py-2 font-medium">When</th>
                            <th className="py-2 font-medium">Device</th>
                            <th className="py-2 font-medium">Browser</th>
                            <th className="py-2 font-medium">Flags</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analytics.recent.map((e) => (
                            <tr key={e.id} className="border-t border-[var(--border)]">
                              <td className="py-2">
                                {new Date(e.timestamp).toLocaleString()}
                              </td>
                              <td className="py-2 capitalize">{e.deviceType || '—'}</td>
                              <td className="py-2">{e.browser || '—'}</td>
                              <td className="py-2 text-xs">
                                {e.isBot ? 'bot' : e.isUnique ? 'unique' : 'return'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No scans yet.</p>
              )}
            </TabPanel>
          </CardContent>
        </Card>

        <Card className="h-fit lg:sticky lg:top-20">
          <CardContent className="flex flex-col items-center p-6">
            <QRPreview data={publicUrl} design={design} size={220} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
