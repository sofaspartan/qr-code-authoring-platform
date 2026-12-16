import QRCodeStyling from 'qr-code-styling'
import { useEffect, useRef, type CSSProperties } from 'react'
import type { QRDesign } from '@/types'
import { getCtaIcon } from '@/lib/cta-icons'
import { buildQrOptions, scaledQuietZone } from '@/lib/qr-options'
import {
  previewCaptionFontPx,
  previewTagFontPx,
  previewTagPadding,
  stickerGapPx,
} from '@/lib/sticker-size'
import { cn } from '@/lib/utils'

const PREVIEW_BACKGROUNDS = {
  standard: 'transparent',
  light: '#ffffff',
  dark: '#0f172a',
  print: '#f8fafc',
} as const

export type PreviewMode = keyof typeof PREVIEW_BACKGROUNDS

export function QRPreview({
  data,
  design,
  size = 240,
  mode = 'standard',
  className,
  /** Thumbnail mode: no chrome padding, no CTA labels, logos omitted under 96px */
  compact = false,
}: {
  data: string
  design: QRDesign
  size?: number
  mode?: PreviewMode
  className?: string
  compact?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const sticker = design.sticker
  const showSticker = Boolean(sticker?.enabled) && !compact
  const isCaption = showSticker && sticker?.style === 'caption'
  const position = sticker?.position || 'below'
  const isRounded = design.backgroundShape === 'rounded'
  const plateRadius = isRounded ? (compact ? 6 : Math.max(10, Math.round(size * 0.08))) : 0
  const plateBg = design.transparentBackground ? 'transparent' : design.backgroundColor

  const captionPad = isCaption ? scaledQuietZone(design, size) : 0
  const qrRenderSize = isCaption ? Math.max(24, size - captionPad * 2) : size

  useEffect(() => {
    if (!hostRef.current || !data) return
    hostRef.current.innerHTML = ''
    const qr = new QRCodeStyling(
      buildQrOptions(data, design, qrRenderSize, {
        omitLogo: compact || qrRenderSize < 96,
        marginOverride: isCaption ? 0 : undefined,
      }),
    )
    qr.append(hostRef.current)

    const svg = hostRef.current.querySelector('svg')
    if (svg) {
      svg.setAttribute('width', '100%')
      svg.setAttribute('height', '100%')
      svg.style.display = 'block'
      svg.style.maxWidth = '100%'
      svg.style.height = 'auto'
    }
  }, [data, design, qrRenderSize, compact, isCaption])

  if (compact) {
    return (
      <div
        className={cn('overflow-hidden', className)}
        style={{
          width: size,
          height: size,
          background: plateBg,
          borderRadius: plateRadius,
        }}
      >
        <div
          ref={hostRef}
          className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
        />
      </div>
    )
  }

  if (isCaption) {
    const fontPx = previewCaptionFontPx(design, size)
    const captionGap = stickerGapPx(design, size)
    return (
      <div
        className={cn(
          'inline-flex flex-col items-center justify-center rounded-2xl p-4',
          className,
        )}
        style={{ background: PREVIEW_BACKGROUNDS[mode] }}
      >
        <div
          className="flex flex-col items-center overflow-hidden"
          style={{
            width: size,
            background: plateBg,
            borderRadius: plateRadius,
            paddingTop: captionPad,
            paddingLeft: captionPad,
            paddingRight: captionPad,
            paddingBottom: captionPad,
          }}
        >
          <div
            ref={hostRef}
            className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
            style={{ width: qrRenderSize, height: qrRenderSize }}
          />
          <div
            className="flex w-full items-center justify-center"
            style={{ marginTop: captionGap }}
          >
            <CtaInline
              design={design}
              fontPx={fontPx}
              color={sticker?.textColor || design.foregroundColor}
            />
          </div>
        </div>
      </div>
    )
  }

  const tagAbove = showSticker && (position === 'above' || position === 'badge')
  const tagBelow =
    showSticker &&
    (position === 'below' ||
      position === 'branded' ||
      position === 'circle' ||
      position === 'border')
  const framed =
    showSticker &&
    (position === 'circle' || position === 'badge' || position === 'border' || position === 'branded')

  return (
    <div
      className={cn(
        'inline-flex flex-col items-center justify-center rounded-2xl p-4',
        className,
      )}
      style={{ background: PREVIEW_BACKGROUNDS[mode] }}
    >
      {tagAbove && (
        <StickerLabel
          design={design}
          size={size}
          style={{ marginBottom: stickerGapPx(design, size) }}
        />
      )}

      <div
        className={cn(
          'relative flex items-center justify-center',
          framed && position === 'circle' && 'rounded-full p-4',
          framed && position === 'badge' && 'rounded-2xl p-3',
          framed && position === 'border' && 'rounded-xl p-3 ring-4',
          framed && position === 'branded' && 'rounded-lg p-3',
        )}
        style={
          framed
            ? {
                background: sticker?.backgroundColor,
                boxShadow:
                  position === 'border'
                    ? `0 0 0 6px ${sticker?.backgroundColor}`
                    : undefined,
              }
            : undefined
        }
      >
        <div
          className="overflow-hidden"
          style={{
            background: plateBg,
            borderRadius: plateRadius,
            width: size,
            height: size,
          }}
        >
          <div
            ref={hostRef}
            className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
          />
        </div>
      </div>

      {tagBelow && (
        <StickerLabel
          design={design}
          size={size}
          style={{ marginTop: stickerGapPx(design, size) }}
        />
      )}
    </div>
  )
}

function CtaInline({
  design,
  fontPx,
  color,
}: {
  design: QRDesign
  fontPx: number
  color: string
}) {
  const sticker = design.sticker
  if (!sticker) return null
  const Icon = getCtaIcon(sticker.icon)
  const placement = sticker.iconPlacement === 'after' ? 'after' : 'before'
  const iconSize = Math.max(12, Math.round(fontPx * 1.05))
  const label = sticker.text || 'Scan Me'
  const gap = Math.max(4, Math.round(fontPx * 0.35))

  return (
    <span
      className="inline-flex items-center font-semibold tracking-wide"
      style={{ color, fontSize: fontPx, gap }}
    >
      {Icon && placement === 'before' && (
        <Icon size={iconSize} strokeWidth={2.25} aria-hidden />
      )}
      <span>{label}</span>
      {Icon && placement === 'after' && (
        <Icon size={iconSize} strokeWidth={2.25} aria-hidden />
      )}
    </span>
  )
}

function StickerLabel({
  design,
  size,
  className,
  style,
}: {
  design: QRDesign
  size: number
  className?: string
  style?: CSSProperties
}) {
  const sticker = design.sticker
  if (!sticker) return null
  const pad = previewTagPadding(design)
  const fontPx = previewTagFontPx(design, size)
  return (
    <div
      className={cn('inline-flex items-center font-semibold tracking-wide', className)}
      style={{
        background: sticker.backgroundColor,
        color: sticker.textColor,
        borderRadius: 9999,
        padding: `${pad.y}px ${pad.x}px`,
        ...style,
      }}
    >
      <CtaInline design={design} fontPx={fontPx} color={sticker.textColor} />
    </div>
  )
}
