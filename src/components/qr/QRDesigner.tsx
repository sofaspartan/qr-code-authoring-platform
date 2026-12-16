import { ImagePlus, X } from 'lucide-react'
import { useEffect, useState, type ChangeEvent } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CTA_ICON_OPTIONS, type CtaIconId } from '@/lib/cta-icons'
import {
  COLOR_PALETTES,
  CTA_PRESETS,
  defaultStickerColorsForBackground,
  defaultStickerColorsForTone,
} from '@/lib/qr-options'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { Asset } from '@/types'
import type {
  BackgroundShape,
  DotStyle,
  EyeStyle,
  QRDesign,
  StickerPosition,
  StickerStyle,
} from '@/types'

const DOT_STYLES: { value: DotStyle; label: string }[] = [
  { value: 'square', label: 'Square' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'dots', label: 'Dots' },
  { value: 'rounded-dots', label: 'Soft dots' },
  { value: 'classy', label: 'Classy' },
  { value: 'classy-rounded', label: 'Classy round' },
]

const EYE_STYLES: { value: EyeStyle; label: string }[] = [
  { value: 'square', label: 'Square' },
  { value: 'extra-rounded', label: 'Rounded' },
  { value: 'dot', label: 'Dot' },
]

const POSITIONS: { value: StickerPosition; label: string }[] = [
  { value: 'below', label: 'Below' },
  { value: 'above', label: 'Above' },
  { value: 'badge', label: 'Badge' },
  { value: 'circle', label: 'Circle' },
  { value: 'border', label: 'Border' },
  { value: 'branded', label: 'Branded' },
]

export type QRDesignerSection = 'colors' | 'modules' | 'appearance' | 'logo' | 'sticker' | 'all'

export function QRDesigner({
  design,
  onChange,
  section = 'all',
}: {
  design: QRDesign
  onChange: (next: QRDesign) => void
  /** Show a single section (for tabbed editors) or everything */
  section?: QRDesignerSection
}) {
  const showColors = section === 'all' || section === 'appearance' || section === 'colors'
  const showModules = section === 'all' || section === 'appearance' || section === 'modules'
  const showLogo = section === 'all' || section === 'logo'
  const showSticker = section === 'all' || section === 'sticker'
  const [library, setLibrary] = useState<Asset[]>([])

  useEffect(() => {
    if (!showLogo) return
    let cancelled = false
    void api
      .listAssets()
      .then(({ items }) => {
        if (!cancelled) setLibrary(items.filter((item) => item.dataUrl))
      })
      .catch(() => {
        if (!cancelled) setLibrary([])
      })
    return () => {
      cancelled = true
    }
  }, [showLogo])

  function patch(partial: Partial<QRDesign>) {
    onChange({ ...design, ...partial })
  }

  function patchSticker(partial: Partial<NonNullable<QRDesign['sticker']>>) {
    const style =
      partial.style ??
      (design.sticker?.style === 'caption' ? 'caption' : 'tag')
    const themed = defaultStickerColorsForBackground(
      design.backgroundColor,
      design.foregroundColor,
      style,
    )
    onChange({
      ...design,
      sticker: {
        enabled: false,
        text: 'Scan Me',
        style: 'tag',
        position: 'below',
        backgroundColor: themed.backgroundColor,
        textColor: themed.textColor,
        fontScale: 1,
        tagScale: 1,
        gap: 12,
        icon: 'none',
        iconPlacement: 'before',
        ...design.sticker,
        ...partial,
      },
    })
  }

  function applyPalette(p: (typeof COLOR_PALETTES)[number]) {
    const style = design.sticker?.style === 'caption' ? 'caption' : 'tag'
    const stickerColors = defaultStickerColorsForTone(p.tone, { fg: p.fg, bg: p.bg }, style)
    onChange({
      ...design,
      foregroundColor: p.fg,
      backgroundColor: p.bg,
      eyeColor: p.eye,
      transparentBackground: false,
      sticker: design.sticker
        ? {
            ...design.sticker,
            ...stickerColors,
          }
        : {
            enabled: false,
            text: 'Scan Me',
            style: 'tag',
            position: 'below',
            ...stickerColors,
            fontScale: 1,
            tagScale: 1,
            gap: 12,
            icon: 'none',
            iconPlacement: 'before',
          },
    })
  }

  const stickerStyle: StickerStyle = design.sticker?.style === 'caption' ? 'caption' : 'tag'
  const fontScale = design.sticker?.fontScale ?? 1
  const tagScale = design.sticker?.tagScale ?? 1
  const gap = design.sticker?.gap ?? 12
  const iconId = (design.sticker?.icon || 'none') as CtaIconId
  const iconPlacement = design.sticker?.iconPlacement === 'after' ? 'after' : 'before'

  const logoEnabled = design.logoEnabled === true || (design.logoEnabled !== false && Boolean(design.logoDataUrl))
  const logoMode = design.logoMode === 'icon' ? 'icon' : 'upload'
  const logoIconId = (design.logoIcon || 'none') as CtaIconId

  async function onLogo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return
    if (file.size > 400_000) {
      alert('Logo must be under 400KB for Phase 2 inline storage.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      patch({
        logoEnabled: true,
        logoMode: 'upload',
        logoDataUrl: String(reader.result),
        logoSize: Math.min(design.logoSize || 0.22, 0.3),
      })
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-6">
      {showColors && (
      <section className="space-y-3">
        {section === 'all' && (
          <h3 className="text-sm font-semibold text-[var(--text)]">Colors</h3>
        )}

        <div className="space-y-2">
          {(
            [
              { tone: 'light' as const, label: 'Dark on light' },
              { tone: 'dark' as const, label: 'Light on dark' },
            ] as const
          ).map((group) => (
            <div key={group.tone} className="space-y-1.5">
              <p className="text-xs text-[var(--text-muted)]">{group.label}</p>
              <div className="flex flex-wrap gap-2">
                {COLOR_PALETTES.filter((p) => p.tone === group.tone).map((p) => {
                  const selected =
                    design.foregroundColor.toLowerCase() === p.fg.toLowerCase() &&
                    design.backgroundColor.toLowerCase() === p.bg.toLowerCase()
                  return (
                    <button
                      key={p.name}
                      type="button"
                      title={p.name}
                      aria-pressed={selected}
                      className={cn(
                        'h-8 w-8 rounded-full border shadow-sm',
                        selected
                          ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                          : 'border-[var(--border)]',
                      )}
                      style={{
                        background: `linear-gradient(135deg, ${p.fg} 50%, ${p.bg} 50%)`,
                      }}
                      onClick={() => applyPalette(p)}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <ColorField
            label="Foreground"
            value={design.foregroundColor}
            onChange={(foregroundColor) => patch({ foregroundColor })}
          />
          <ColorField
            label="Background"
            value={design.backgroundColor}
            onChange={(backgroundColor) => patch({ backgroundColor, transparentBackground: false })}
          />
          <ColorField
            label="Eyes"
            value={design.eyeColor}
            onChange={(eyeColor) => patch({ eyeColor })}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <input
            type="checkbox"
            checked={Boolean(design.transparentBackground)}
            onChange={(e) => patch({ transparentBackground: e.target.checked })}
          />
          Transparent background
        </label>
        <div className="space-y-2">
          <Label>Background shape</Label>
          <div className="flex gap-2">
            {(
              [
                { value: 'square', label: 'Square' },
                { value: 'rounded', label: 'Rounded' },
              ] as const satisfies ReadonlyArray<{ value: BackgroundShape; label: string }>
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm',
                  (design.backgroundShape || 'square') === option.value
                    ? 'border-[var(--accent)] bg-blue-50 text-[var(--text)]'
                    : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]',
                )}
                onClick={() => patch({ backgroundShape: option.value })}
              >
                <span
                  className={cn(
                    'h-5 w-5 border-2 border-current',
                    option.value === 'rounded' ? 'rounded-md' : 'rounded-none',
                  )}
                  aria-hidden
                />
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="export-padding">Padding from edge</Label>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {design.exportPadding ?? 16}px
            </span>
          </div>
          <input
            id="export-padding"
            type="range"
            min={0}
            max={80}
            step={2}
            value={design.exportPadding ?? 16}
            onChange={(e) => patch({ exportPadding: Number(e.target.value) })}
            className="w-full"
          />
          <p className="text-xs text-[var(--text-subtle)]">
            Quiet zone between the QR modules and the edge of the background plate.
          </p>
        </div>
      </section>
      )}

      {showModules && (
      <>
      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Module pattern</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {DOT_STYLES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={cn(
                'rounded-md border px-3 py-2 text-left text-sm',
                design.dotStyle === s.value
                  ? 'border-[var(--accent)] bg-blue-50 text-[var(--text)]'
                  : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]',
              )}
              onClick={() => patch({ dotStyle: s.value })}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Eye style</h3>
        <div className="flex flex-wrap gap-2">
          {EYE_STYLES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={cn(
                'rounded-md border px-3 py-2 text-sm',
                design.eyeStyle === s.value
                  ? 'border-[var(--accent)] bg-blue-50'
                  : 'border-[var(--border)] text-[var(--text-muted)]',
              )}
              onClick={() => patch({ eyeStyle: s.value })}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>
      </>
      )}

      {showLogo && (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          {section === 'all' ? (
            <h3 className="text-sm font-semibold">Logo</h3>
          ) : (
            <span className="text-sm font-medium text-[var(--text-muted)]">Center logo</span>
          )}
          <label className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={logoEnabled}
              onChange={(e) =>
                patch({
                  logoEnabled: e.target.checked,
                  ...(e.target.checked && !design.logoMode
                    ? { logoMode: design.logoDataUrl ? 'upload' : 'icon' }
                    : {}),
                })
              }
            />
            Enable
          </label>
        </div>

        {logoEnabled && (
          <div className="space-y-3 rounded-lg border border-[var(--border)] p-3">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: 'upload' as const, label: 'Upload image' },
                  { value: 'icon' as const, label: 'Icon' },
                ]
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={cn(
                    'rounded-md border px-3 py-2 text-sm',
                    logoMode === option.value
                      ? 'border-[var(--accent)] bg-blue-50'
                      : 'border-[var(--border)] text-[var(--text-muted)]',
                  )}
                  onClick={() =>
                    patch({
                      logoMode: option.value,
                      ...(option.value === 'icon' && (!design.logoIcon || design.logoIcon === 'none')
                        ? { logoIcon: 'ScanLine', logoIconColor: design.foregroundColor }
                        : {}),
                    })
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>

            {logoMode === 'upload' && (
              <div className="space-y-3">
                {library.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-[var(--text-muted)]">From your library</p>
                    <div className="flex gap-2 overflow-x-auto">
                      {library.map((asset) => (
                        <button
                          key={asset.id}
                          type="button"
                          title={asset.name}
                          className={cn(
                            'h-12 w-12 shrink-0 overflow-hidden rounded-md border bg-white',
                            design.logoAssetId === asset.id
                              ? 'border-[var(--accent)]'
                              : 'border-[var(--border)]',
                          )}
                          onClick={() =>
                            patch({
                              logoEnabled: true,
                              logoMode: 'upload',
                              logoDataUrl: asset.dataUrl,
                              logoAssetId: asset.id,
                            })
                          }
                        >
                          <img src={asset.dataUrl} alt="" className="h-full w-full object-contain" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {design.logoDataUrl ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={design.logoDataUrl}
                      alt="Logo"
                      className="h-12 w-12 rounded-md border border-[var(--border)] object-contain bg-white"
                    />
                    <div className="flex flex-1 flex-col gap-2">
                      <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[var(--border)] px-3 py-2 text-xs text-[var(--text-muted)] hover:bg-[var(--surface-muted)]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        Replace
                        <input type="file" accept="image/*" className="hidden" onChange={onLogo} />
                      </label>
                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--border)] px-3 py-2 text-xs text-[var(--text-muted)]"
                        onClick={() => patch({ logoDataUrl: undefined })}
                      >
                        <X className="h-3.5 w-3.5" />
                        Remove file
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-muted)]/50 px-4 py-6 text-sm text-[var(--text-muted)] hover:bg-[var(--surface-muted)]">
                    <ImagePlus className="h-4 w-4" />
                    Upload logo (PNG/JPG/SVG, max 400KB)
                    <input type="file" accept="image/*" className="hidden" onChange={onLogo} />
                  </label>
                )}
              </div>
            )}

            {logoMode === 'icon' && (
              <div className="space-y-3">
                <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-md border border-[var(--border)] p-2 sm:grid-cols-8">
                  {CTA_ICON_OPTIONS.filter((o) => o.id !== 'none').map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      title={label}
                      className={cn(
                        'flex h-9 items-center justify-center rounded-md border text-[var(--text-muted)]',
                        logoIconId === id
                          ? 'border-[var(--accent)] bg-blue-50 text-[var(--accent)]'
                          : 'border-transparent hover:bg-[var(--surface-muted)]',
                      )}
                      onClick={() =>
                        patch({
                          logoIcon: id,
                          logoIconColor: design.logoIconColor || design.foregroundColor,
                        })
                      }
                    >
                      {Icon ? <Icon className="h-4 w-4" /> : null}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <ColorField
                    label="Icon color"
                    value={design.logoIconColor || design.foregroundColor}
                    onChange={(logoIconColor) => patch({ logoIconColor })}
                  />
                  <ColorField
                    label="Icon plate"
                    value={design.logoBackground || '#ffffff'}
                    onChange={(logoBackground) => patch({ logoBackground })}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="logo-size">Logo size</Label>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {Math.round((design.logoSize || 0.2) * 100)}%
                </span>
              </div>
              <input
                id="logo-size"
                type="range"
                min={0.12}
                max={0.3}
                step={0.01}
                value={design.logoSize}
                onChange={(e) => patch({ logoSize: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <p className="text-xs text-[var(--text-subtle)]">
              Logos use error correction H. Keep them small for reliable scanning.
            </p>
          </div>
        )}
      </section>
      )}

      {showSticker && (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          {section === 'all' ? (
            <h3 className="text-sm font-semibold">Sticker / CTA</h3>
          ) : (
            <span className="text-sm font-medium text-[var(--text-muted)]">Call-to-action</span>
          )}
          <label className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={Boolean(design.sticker?.enabled)}
              onChange={(e) => patchSticker({ enabled: e.target.checked })}
            />
            Enable
          </label>
        </div>
        {design.sticker?.enabled && (
          <div className="space-y-3 rounded-lg border border-[var(--border)] p-3">
            <div className="space-y-2">
              <Label>CTA style</Label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      value: 'tag' as const,
                      label: 'Tag',
                      hint: 'Pill badge outside the code',
                    },
                    {
                      value: 'caption' as const,
                      label: 'Caption',
                      hint: 'Text inside the plate, below the code',
                    },
                  ] satisfies ReadonlyArray<{
                    value: StickerStyle
                    label: string
                    hint: string
                  }>
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(
                      'rounded-md border px-3 py-2 text-left',
                      stickerStyle === option.value
                        ? 'border-[var(--accent)] bg-blue-50'
                        : 'border-[var(--border)] text-[var(--text-muted)]',
                    )}
                    onClick={() =>
                      patchSticker({
                        style: option.value,
                        ...(option.value === 'caption'
                          ? { position: 'below' as const }
                          : {}),
                        ...defaultStickerColorsForBackground(
                          design.backgroundColor,
                          design.foregroundColor,
                          option.value,
                        ),
                      })
                    }
                  >
                    <div className="text-sm font-medium text-[var(--text)]">{option.label}</div>
                    <div className="mt-0.5 text-xs text-[var(--text-subtle)]">{option.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {CTA_PRESETS.map((text) => (
                <button
                  key={text}
                  type="button"
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs',
                    design.sticker?.text === text
                      ? 'border-[var(--accent)] bg-blue-50'
                      : 'border-[var(--border)]',
                  )}
                  onClick={() => patchSticker({ text })}
                >
                  {text}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cta-text">Custom text</Label>
              <Input
                id="cta-text"
                maxLength={40}
                value={design.sticker.text}
                onChange={(e) => patchSticker({ text: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Icon</Label>
              <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-md border border-[var(--border)] p-2 sm:grid-cols-8">
                {CTA_ICON_OPTIONS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    title={label}
                    className={cn(
                      'flex h-9 items-center justify-center rounded-md border text-[var(--text-muted)]',
                      iconId === id
                        ? 'border-[var(--accent)] bg-blue-50 text-[var(--accent)]'
                        : 'border-transparent hover:bg-[var(--surface-muted)]',
                    )}
                    onClick={() => patchSticker({ icon: id })}
                  >
                    {Icon ? <Icon className="h-4 w-4" /> : <span className="text-[10px]">None</span>}
                  </button>
                ))}
              </div>
              {iconId !== 'none' && (
                <div className="flex gap-2">
                  {(
                    [
                      { value: 'before' as const, label: 'Before text' },
                      { value: 'after' as const, label: 'After text' },
                    ]
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={cn(
                        'flex-1 rounded-md border px-3 py-2 text-xs',
                        iconPlacement === option.value
                          ? 'border-[var(--accent)] bg-blue-50'
                          : 'border-[var(--border)] text-[var(--text-muted)]',
                      )}
                      onClick={() => patchSticker({ iconPlacement: option.value })}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {stickerStyle === 'tag' && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {POSITIONS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    className={cn(
                      'rounded-md border px-2 py-2 text-xs',
                      design.sticker?.position === p.value
                        ? 'border-[var(--accent)] bg-blue-50'
                        : 'border-[var(--border)] text-[var(--text-muted)]',
                    )}
                    onClick={() => patchSticker({ position: p.value })}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {stickerStyle === 'tag' && (
                <ColorField
                  label="Tag bg"
                  value={design.sticker.backgroundColor}
                  onChange={(backgroundColor) => patchSticker({ backgroundColor })}
                />
              )}
              <ColorField
                label="Text"
                value={design.sticker.textColor}
                onChange={(textColor) => patchSticker({ textColor })}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="cta-font-scale">Font size</Label>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {Math.round(fontScale * 100)}%
                </span>
              </div>
              <input
                id="cta-font-scale"
                type="range"
                min={0.7}
                max={3}
                step={0.05}
                value={fontScale}
                onChange={(e) => patchSticker({ fontScale: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            {stickerStyle === 'tag' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="cta-tag-scale">Tag size</Label>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {Math.round(tagScale * 100)}%
                  </span>
                </div>
                <input
                  id="cta-tag-scale"
                  type="range"
                  min={0.7}
                  max={1.6}
                  step={0.05}
                  value={tagScale}
                  onChange={(e) => patchSticker({ tagScale: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="cta-gap">Distance from QR</Label>
                <span className="font-mono text-xs text-[var(--text-muted)]">{gap}px</span>
              </div>
              <input
                id="cta-gap"
                type="range"
                min={0}
                max={48}
                step={1}
                value={gap}
                onChange={(e) => patchSticker({ gap: Number(e.target.value) })}
                className="w-full"
              />
              <p className="text-xs text-[var(--text-subtle)]">
                Vertical space between the code and the {stickerStyle === 'caption' ? 'caption' : 'tag'}.
              </p>
            </div>

            {stickerStyle === 'caption' && (
              <p className="text-xs text-[var(--text-subtle)]">
                Caption sits inside the QR background plate (square or rounded) below the modules.
              </p>
            )}
            {stickerStyle === 'tag' && (
              <p className="text-xs text-[var(--text-subtle)]">
                The QR plate still follows your square / rounded background setting; the tag sits
                outside it.
              </p>
            )}
          </div>
        )}
      </section>
      )}
    </div>
  )
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={normalizeHex(value)}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-9 cursor-pointer rounded border border-[var(--border)] bg-transparent p-0.5"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-xs"
        />
      </div>
    </div>
  )
}

function normalizeHex(value: string) {
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value
  return '#000000'
}
