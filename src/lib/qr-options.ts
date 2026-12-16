import type { Options } from 'qr-code-styling'
import type { DotStyle, EyeStyle, QRDesign } from '@/types'
import { resolveLogoImage } from '@/lib/logo'

/** Reference size used when interpreting exportPadding as absolute pixels. */
export const QR_PADDING_REFERENCE_SIZE = 1024

function mapDotStyle(style: DotStyle): NonNullable<Options['dotsOptions']>['type'] {
  switch (style) {
    case 'rounded':
      return 'rounded'
    case 'dots':
      return 'dots'
    case 'rounded-dots':
      return 'extra-rounded'
    case 'classy':
      return 'classy'
    case 'classy-rounded':
      return 'classy-rounded'
    default:
      return 'square'
  }
}

function mapEyeStyle(style: EyeStyle): NonNullable<Options['cornersSquareOptions']>['type'] {
  switch (style) {
    case 'extra-rounded':
      return 'extra-rounded'
    case 'dot':
      return 'dot'
    default:
      return 'square'
  }
}

/**
 * Quiet-zone padding in pixels for the current render size.
 * Uses the configured value directly on normal/large canvases; scales down
 * for tiny thumbnails so margin never swallows the QR modules.
 */
export function scaledQuietZone(design: QRDesign, size: number): number {
  const configured = Math.max(0, design.exportPadding ?? 16)
  const maxAllowed = Math.max(2, Math.floor(size * 0.2))
  if (size >= 200) {
    return Math.min(configured, maxAllowed)
  }
  const scaled = Math.round((configured / QR_PADDING_REFERENCE_SIZE) * Math.max(size, 1))
  return Math.min(Math.max(scaled, 2), maxAllowed)
}

export function buildQrOptions(
  data: string,
  design: QRDesign,
  size = 280,
  options?: { omitLogo?: boolean; /** Override quiet-zone; use 0 when an outer plate supplies padding */ marginOverride?: number },
): Options {
  const omitLogo = options?.omitLogo || size < 96
  const logoImage = omitLogo ? undefined : resolveLogoImage(design)
  const hasLogo = Boolean(logoImage)
  const logoSize = Math.min(0.35, Math.max(0.1, design.logoSize || 0.2))
  const bg = design.transparentBackground ? 'transparent' : design.backgroundColor
  const margin =
    options?.marginOverride !== undefined
      ? Math.max(0, options.marginOverride)
      : scaledQuietZone(design, size)

  const qrOptions: Options = {
    width: size,
    height: size,
    type: 'svg',
    data,
    margin,
    qrOptions: {
      errorCorrectionLevel: hasLogo ? 'H' : 'M',
    },
    dotsOptions: {
      color: design.foregroundColor,
      type: mapDotStyle(design.dotStyle),
    },
    cornersSquareOptions: {
      color: design.eyeColor || design.foregroundColor,
      type: mapEyeStyle(design.eyeStyle),
    },
    cornersDotOptions: {
      color: design.eyeColor || design.foregroundColor,
      type: design.eyeStyle === 'dot' ? 'dot' : 'square',
    },
    backgroundOptions: {
      color: bg,
      // 0 = sharp square plate; ~0.2 = rounded rectangle (library range 0–0.5)
      round: design.backgroundShape === 'rounded' ? 0.2 : 0,
    },
    imageOptions: {
      crossOrigin: 'anonymous',
      margin: Math.max(2, Math.round(size * 0.02)),
      imageSize: logoSize,
      hideBackgroundDots: true,
      saveAsBlob: true,
    },
  }

  if (design.gradient?.enabled) {
    const rotation =
      design.gradient.direction === 'vertical'
        ? 0.5
        : design.gradient.direction === 'diagonal'
          ? 0.25
          : 0
    qrOptions.dotsOptions = {
      ...qrOptions.dotsOptions,
      gradient: {
        type: 'linear',
        rotation,
        colorStops: [
          { offset: 0, color: design.gradient.startColor },
          { offset: 1, color: design.gradient.endColor },
        ],
      },
    }
  }

  if (logoImage) {
    qrOptions.image = logoImage
  }

  return qrOptions
}

export const CTA_PRESETS = [
  'Scan Me',
  'Scan Here',
  'Learn More',
  'View Menu',
  'Download Now',
  'Visit Website',
] as const

export const COLOR_PALETTES = [
  // Dark modules on light plate
  { name: 'Ink', tone: 'light', fg: '#0f172a', bg: '#ffffff', eye: '#0f172a' },
  { name: 'Ocean', tone: 'light', fg: '#0c4a6e', bg: '#f0f9ff', eye: '#0369a1' },
  { name: 'Forest', tone: 'light', fg: '#14532d', bg: '#f0fdf4', eye: '#15803d' },
  { name: 'Slate', tone: 'light', fg: '#334155', bg: '#f8fafc', eye: '#1e293b' },
  { name: 'Contrast', tone: 'light', fg: '#000000', bg: '#ffffff', eye: '#000000' },
  // Light modules on dark plate
  { name: 'Midnight', tone: 'dark', fg: '#ffffff', bg: '#0f172a', eye: '#ffffff' },
  { name: 'Deep Ocean', tone: 'dark', fg: '#e0f2fe', bg: '#0c4a6e', eye: '#bae6fd' },
  { name: 'Night Forest', tone: 'dark', fg: '#dcfce7', bg: '#14532d', eye: '#bbf7d0' },
  { name: 'Charcoal', tone: 'dark', fg: '#f8fafc', bg: '#1e293b', eye: '#e2e8f0' },
  { name: 'Inverse', tone: 'dark', fg: '#ffffff', bg: '#000000', eye: '#ffffff' },
] as const

export type ColorPaletteTone = (typeof COLOR_PALETTES)[number]['tone']

/** Relative luminance 0–1 for a #rrggbb color */
export function hexLuminance(hex: string): number {
  const raw = hex.trim().replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return 1
  const r = parseInt(raw.slice(0, 2), 16)
  const g = parseInt(raw.slice(2, 4), 16)
  const b = parseInt(raw.slice(4, 6), 16)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

export function isDarkBackground(hex: string): boolean {
  return hexLuminance(hex) < 0.45
}

/**
 * Default sticker/CTA colors for a QR plate tone.
 * Dark plates get a light/white CTA; light plates keep the ink tag.
 */
export function defaultStickerColorsForTone(
  tone: ColorPaletteTone,
  palette: { fg: string; bg: string },
  style: 'tag' | 'caption' = 'tag',
): { backgroundColor: string; textColor: string } {
  if (tone === 'dark') {
    if (style === 'caption') {
      return {
        backgroundColor: palette.bg,
        textColor: palette.fg,
      }
    }
    return {
      backgroundColor: '#ffffff',
      textColor: palette.bg,
    }
  }

  if (style === 'caption') {
    return {
      backgroundColor: palette.bg,
      textColor: palette.fg,
    }
  }

  return {
    backgroundColor: palette.fg,
    textColor: '#ffffff',
  }
}

export function defaultStickerColorsForBackground(
  backgroundColor: string,
  foregroundColor: string,
  style: 'tag' | 'caption' = 'tag',
) {
  return defaultStickerColorsForTone(
    isDarkBackground(backgroundColor) ? 'dark' : 'light',
    { fg: foregroundColor, bg: backgroundColor },
    style,
  )
}
