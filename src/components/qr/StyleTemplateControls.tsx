import { BookmarkPlus, Check, Palette, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRPreview } from '@/components/qr/QRPreview'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cloneDesign } from '@/lib/clone-design'
import { cn } from '@/lib/utils'
import { api, ApiError } from '@/services/api'
import type { QRDesign, StyleTemplate } from '@/types'

const PREVIEW_DATA = 'https://qraft.app/style-preview'

export function StyleTemplateControls({
  design,
  onApply,
  className,
}: {
  design: QRDesign
  onApply: (design: QRDesign) => void
  className?: string
}) {
  const [templates, setTemplates] = useState<StyleTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [name, setName] = useState('')
  const [savedFlash, setSavedFlash] = useState(false)
  const [appliedId, setAppliedId] = useState<string | null>(null)

  async function refresh() {
    setLoading(true)
    setError(null)
    try {
      const { items } = await api.listStyleTemplates()
      setTemplates(items)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load styles')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  async function saveTemplate() {
    const trimmed = name.trim()
    if (!trimmed) return
    setSaving(true)
    setError(null)
    try {
      const { template } = await api.createStyleTemplate({
        name: trimmed,
        design: cloneDesign(design),
      })
      setTemplates((prev) => [template, ...prev.filter((t) => t.id !== template.id)])
      setName('')
      setSaveOpen(false)
      setSavedFlash(true)
      window.setTimeout(() => setSavedFlash(false), 1800)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save style')
    } finally {
      setSaving(false)
    }
  }

  async function removeTemplate(id: string) {
    if (!confirm('Delete this style template?')) return
    try {
      await api.deleteStyleTemplate(id)
      setTemplates((prev) => prev.filter((t) => t.id !== id))
      if (appliedId === id) setAppliedId(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete style')
    }
  }

  function apply(template: StyleTemplate) {
    onApply(cloneDesign(template.design))
    setAppliedId(template.id)
  }

  return (
    <div
      className={cn(
        'space-y-3 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
          <Palette className="h-4 w-4 text-[var(--accent)]" />
          Style templates
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/styles"
            className="text-xs text-[var(--text-muted)] underline-offset-2 hover:text-[var(--accent)] hover:underline"
          >
            Manage
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSaveOpen((v) => !v)}
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Save as style
          </Button>
        </div>
      </div>

      <p className="text-xs text-[var(--text-subtle)]">
        Reuse a full look — colors, modules, logo, CTA, and padding — on any QR code.
      </p>

      {saveOpen && (
        <div className="flex flex-col gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Label htmlFor="style-template-name">Style name</Label>
            <Input
              id="style-template-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Brand poster — midnight"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void saveTemplate()
                }
              }}
            />
          </div>
          <Button
            type="button"
            size="sm"
            disabled={saving || !name.trim()}
            onClick={() => void saveTemplate()}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      )}

      {savedFlash && (
        <p className="flex items-center gap-1.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          Style saved
        </p>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading styles…</p>
      ) : templates.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">
          No saved styles yet. Design a code, then use Save as style.
        </p>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {templates.map((template) => {
            const active = appliedId === template.id
            return (
              <div
                key={template.id}
                className={cn(
                  'group relative w-[7.5rem] shrink-0 rounded-lg border bg-[var(--surface)] p-2 transition-colors',
                  active
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/20'
                    : 'border-[var(--border)] hover:border-[var(--accent)]/50',
                )}
              >
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => apply(template)}
                  title={`Apply “${template.name}”`}
                >
                  <div className="flex justify-center rounded-md bg-[var(--surface-muted)]/70 p-1.5">
                    <QRPreview
                      data={PREVIEW_DATA}
                      design={template.design}
                      size={72}
                      compact
                    />
                  </div>
                  <div className="mt-1.5 truncate text-xs font-medium text-[var(--text)]">
                    {template.name}
                  </div>
                  <div className="text-[10px] text-[var(--text-subtle)]">
                    {active ? 'Applied' : 'Click to apply'}
                  </div>
                </button>
                <button
                  type="button"
                  className="absolute right-1 top-1 rounded bg-[var(--surface)]/90 p-1 text-[var(--text-muted)] opacity-0 shadow-sm transition-opacity hover:text-red-600 group-hover:opacity-100"
                  aria-label={`Delete ${template.name}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    void removeTemplate(template.id)
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
