import type { QRDesign } from '@/types'

const GAP_REFERENCE_SIZE = 280

export function stickerFontScale(design: QRDesign): number {
  const scale = design.sticker?.fontScale ?? 1
  return Math.min(3, Math.max(0.6, scale))
}

export function stickerTagScale(design: QRDesign): number {
  const scale = design.sticker?.tagScale ?? 1
  return Math.min(2, Math.max(0.6, scale))
}

/** Vertical distance between QR and tag/caption, scaled to render size. */
export function stickerGapPx(design: QRDesign, size: number): number {
  const configured = Math.max(0, Math.min(64, design.sticker?.gap ?? 12))
  return Math.max(0, Math.round(configured * (size / GAP_REFERENCE_SIZE)))
}

/** Preview font size in px for a given QR preview size */
export function previewCaptionFontPx(design: QRDesign, size: number): number {
  return Math.max(9, Math.round(size * 0.055 * stickerFontScale(design)))
}

export function previewTagFontPx(design: QRDesign, size: number): number {
  return Math.max(10, Math.round(14 * stickerFontScale(design) * Math.min(1.2, size / 220)))
}

export function previewTagPadding(design: QRDesign): { x: number; y: number } {
  const scale = stickerTagScale(design)
  return {
    x: Math.round(16 * scale),
    y: Math.round(6 * scale),
  }
}
