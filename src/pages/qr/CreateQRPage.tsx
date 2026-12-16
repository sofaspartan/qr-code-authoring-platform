import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { QRDesigner, type QRDesignerSection } from '@/components/qr/QRDesigner'
import { QRPreview, type PreviewMode } from '@/components/qr/QRPreview'
import { StyleTemplateControls } from '@/components/qr/StyleTemplateControls'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs } from '@/components/ui/tabs'
import { cloneDesign } from '@/lib/clone-design'
import { exportQr } from '@/lib/qr-export'
import { publicQrUrl } from '@/lib/qr-public-url'
import { cn } from '@/lib/utils'
import { api, ApiError } from '@/services/api'
import { DEFAULT_QR_DESIGN, type QRCodeRecord, type QRDesign } from '@/types'

const STEPS = ['Destination', 'Configure', 'Design', 'Details', 'Export'] as const

const DESIGN_TABS = [
  { id: 'colors', label: 'Colors' },
  { id: 'modules', label: 'Modules' },
  { id: 'logo', label: 'Logo' },
  { id: 'sticker', label: 'Sticker / CTA' },
] as const satisfies ReadonlyArray<{ id: QRDesignerSection; label: string }>

type DesignTab = (typeof DESIGN_TABS)[number]['id']

export function CreateQRPage() {
  const location = useLocation()
  const [step, setStep] = useState(0)
  const [destinationUrl, setDestinationUrl] = useState('https://')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [design, setDesign] = useState<QRDesign>(cloneDesign(DEFAULT_QR_DESIGN))
  const [designTab, setDesignTab] = useState<DesignTab>('colors')
  const [folderId, setFolderId] = useState('')
  const [folders, setFolders] = useState<{ id: string; name: string }[]>([])
  const [previewMode, setPreviewMode] = useState<PreviewMode>('standard')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<QRCodeRecord | null>(null)
  const [exporting, setExporting] = useState<string | null>(null)

  useEffect(() => {
    void api.listFolders().then(({ items }) => setFolders(items)).catch(() => setFolders([]))
  }, [])

  useEffect(() => {
    const templateId = (location.state as { styleTemplateId?: string } | null)?.styleTemplateId
    if (!templateId) return
    void (async () => {
      try {
        const { items } = await api.listStyleTemplates()
        const match = items.find((t) => t.id === templateId)
        if (match) {
          setDesign(cloneDesign(match.design))
          setStep(2)
        }
      } catch {
        // Ignore — user can still pick a style manually
      }
    })()
  }, [location.state])

  const previewData = useMemo(() => {
    if (created) return publicQrUrl(created.shortCode)
    return 'https://qraft.app/preview'
  }, [created])

  function canContinue() {
    if (step === 0) return true
    if (step === 1) {
      try {
        const u = new URL(
          destinationUrl.startsWith('http') ? destinationUrl : `https://${destinationUrl}`,
        )
        return u.protocol === 'http:' || u.protocol === 'https:'
      } catch {
        return false
      }
    }
    if (step === 3) return name.trim().length > 0
    return true
  }

  async function createAndContinue() {
    setError(null)
    setSaving(true)
    try {
      const { qr } = await api.createQrCode({
        name: name.trim(),
        description: description.trim() || undefined,
        destinationUrl,
        design,
        folderId: folderId || undefined,
      })
      setCreated(qr)
      setStep(4)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create QR code')
    } finally {
      setSaving(false)
    }
  }

  async function handleExport(format: 'png' | 'svg' | 'jpg' | 'pdf') {
    if (!created) return
    setExporting(format)
    try {
      await exportQr({
        data: publicQrUrl(created.shortCode),
        design: created.design,
        format,
        size: format === 'pdf' ? 1200 : 1024,
        filename: `${created.name.replace(/\s+/g, '-').toLowerCase()}.${format}`,
        qrCodeId: created.id,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/app/qr-codes">
          <Button variant="ghost" size="icon" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create QR code</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Dynamic website destination with permanent public URL
          </p>
        </div>
      </div>

      <ol className="flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium',
              i === step
                ? 'bg-[var(--accent)] text-white'
                : i < step
                  ? 'bg-blue-50 text-[var(--accent)]'
                  : 'bg-[var(--surface-muted)] text-[var(--text-muted)]',
            )}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>{STEPS[step]}</CardTitle>
            <CardDescription>
              {step === 0 && 'Phase 2 supports website URL destinations.'}
              {step === 1 && 'Enter the URL visitors should open when they scan.'}
              {step === 2 && 'Customize colors, patterns, logo, and CTA sticker.'}
              {step === 3 && 'Name your code. The public short URL is assigned on create.'}
              {step === 4 && 'Download exports. Changing the destination later keeps this URL.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {step === 0 && (
              <button
                type="button"
                className="w-full rounded-xl border-2 border-[var(--accent)] bg-blue-50/50 p-4 text-left"
              >
                <div className="font-medium">Website URL</div>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Redirect scanners to any http/https page. Other destination types arrive in Phase
                  3.
                </p>
              </button>
            )}

            {step === 1 && (
              <div className="space-y-1.5">
                <Label htmlFor="url">Destination URL</Label>
                <Input
                  id="url"
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                  placeholder="https://example.com/landing"
                />
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <StyleTemplateControls design={design} onApply={setDesign} />
                <Tabs tabs={DESIGN_TABS} value={designTab} onChange={setDesignTab} />
                <QRDesigner design={design} onChange={setDesign} section={designTab} />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Spring campaign poster"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="folder">Folder / campaign</Label>
                  <select
                    id="folder"
                    className="flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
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
                  <Label htmlFor="description">Description (optional)</Label>
                  <Input
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Used on outdoor posters"
                  />
                </div>
              </div>
            )}

            {step === 4 && created && (
              <div className="space-y-4">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  <div className="flex items-center gap-2 font-medium">
                    <Check className="h-4 w-4" />
                    QR code created
                  </div>
                  <p className="mt-1 break-all font-mono text-xs">
                    {publicQrUrl(created.shortCode)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['png', 'svg', 'jpg', 'pdf'] as const).map((format) => (
                    <Button
                      key={format}
                      variant="outline"
                      disabled={Boolean(exporting)}
                      onClick={() => void handleExport(format)}
                    >
                      {exporting === format ? 'Exporting…' : `Download ${format.toUpperCase()}`}
                    </Button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Link to={`/app/qr-codes/${created.id}`}>
                    <Button>Open QR details</Button>
                  </Link>
                  <Link to="/app/qr-codes">
                    <Button variant="outline">All QR codes</Button>
                  </Link>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            {step < 4 && (
              <div className="flex justify-between pt-2">
                <Button
                  variant="outline"
                  disabled={step === 0 || saving}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                >
                  Back
                </Button>
                {step < 3 ? (
                  <Button disabled={!canContinue()} onClick={() => setStep((s) => s + 1)}>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button disabled={!canContinue() || saving} onClick={() => void createAndContinue()}>
                    {saving ? 'Creating…' : 'Generate QR'}
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div className="flex flex-wrap gap-1">
            {(['standard', 'light', 'dark', 'print'] as PreviewMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={cn(
                  'rounded-md px-2 py-1 text-xs capitalize',
                  previewMode === m
                    ? 'bg-[var(--surface-muted)] font-medium'
                    : 'text-[var(--text-muted)]',
                )}
                onClick={() => setPreviewMode(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <Card className="flex items-center justify-center p-4">
            <QRPreview data={previewData} design={design} mode={previewMode} size={220} />
          </Card>
          <p className="text-center text-xs text-[var(--text-subtle)]">
            Preview uses a placeholder until the permanent URL is generated.
          </p>
        </div>
      </div>
    </div>
  )
}
