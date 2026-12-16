import { jsPDF } from 'jspdf'
import QRCodeStyling from 'qr-code-styling'
import type { QRDesign } from '@/types'
import { lucideIconToImage } from './cta-icons'
import { buildQrOptions, scaledQuietZone } from './qr-options'
import { stickerFontScale, stickerGapPx, stickerTagScale } from './sticker-size'

async function renderBaseQr(
  data: string,
  design: QRDesign,
  size: number,
  options?: { marginOverride?: number },
): Promise<QRCodeStyling> {
  return new QRCodeStyling(buildQrOptions(data, design, size, options))
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function plateCornerRadius(design: QRDesign, size: number): number {
  return design.backgroundShape === 'rounded' ? Math.round(size * 0.08) : 0
}

async function drawCtaLabel(
  ctx: CanvasRenderingContext2D,
  design: QRDesign,
  centerX: number,
  centerY: number,
  fontPx: number,
  color: string,
): Promise<{ width: number; height: number }> {
  const sticker = design.sticker!
  const label = sticker.text || 'Scan Me'
  const iconSize = Math.max(12, Math.round(fontPx * 1.05))
  const iconGap = Math.max(4, Math.round(fontPx * 0.35))
  const placement = sticker.iconPlacement === 'after' ? 'after' : 'before'
  const iconImg = await lucideIconToImage(sticker.icon || 'none', color, iconSize)

  ctx.font = `600 ${fontPx}px "IBM Plex Sans", system-ui, sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const textW = ctx.measureText(label).width
  const contentW = textW + (iconImg ? iconSize + iconGap : 0)
  let x = centerX - contentW / 2

  if (iconImg && placement === 'before') {
    ctx.drawImage(iconImg, x, centerY - iconSize / 2, iconSize, iconSize)
    x += iconSize + iconGap
  }

  ctx.fillStyle = color
  ctx.fillText(label, x, centerY)
  x += textW

  if (iconImg && placement === 'after') {
    ctx.drawImage(iconImg, x + iconGap, centerY - iconSize / 2, iconSize, iconSize)
  }

  return { width: contentW, height: Math.max(fontPx, iconSize) }
}

function drawQrPlate(
  ctx: CanvasRenderingContext2D,
  design: QRDesign,
  qrX: number,
  qrY: number,
  size: number,
  img: ImageBitmap,
) {
  const radius = plateCornerRadius(design, size)
  const plateBg = design.transparentBackground ? '#ffffff' : design.backgroundColor

  ctx.fillStyle = plateBg
  if (radius > 0) {
    roundRect(ctx, qrX, qrY, size, size, radius)
    ctx.fill()
    ctx.save()
    roundRect(ctx, qrX, qrY, size, size, radius)
    ctx.clip()
    ctx.drawImage(img, qrX, qrY, size, size)
    ctx.restore()
  } else {
    ctx.fillRect(qrX, qrY, size, size)
    ctx.drawImage(img, qrX, qrY, size, size)
  }
}

async function composeCaption(
  qrBlob: Blob,
  design: QRDesign,
  size: number,
  mime: 'image/png' | 'image/jpeg',
): Promise<Blob> {
  const sticker = design.sticker!
  const img = await createImageBitmap(qrBlob)
  const fontScale = stickerFontScale(design)
  // Same quiet-zone control as non-caption designs — inset from plate edge
  const pad = scaledQuietZone(design, size)
  const fontPx = Math.round(size * 0.055 * fontScale)
  const captionGap = stickerGapPx(design, size)
  const captionBand = fontPx + captionGap
  const qrSize = Math.max(32, size - pad * 2)
  const width = size
  const height = pad + qrSize + captionBand + pad
  const radius = plateCornerRadius(design, size)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return qrBlob

  const plateBg =
    design.transparentBackground && mime === 'image/png'
      ? 'rgba(0,0,0,0)'
      : design.backgroundColor || '#ffffff'

  if (radius > 0) {
    roundRect(ctx, 0, 0, width, height, radius)
    ctx.fillStyle = plateBg
    ctx.fill()
    ctx.save()
    roundRect(ctx, 0, 0, width, height, radius)
    ctx.clip()
  } else if (!(design.transparentBackground && mime === 'image/png')) {
    ctx.fillStyle = plateBg
    ctx.fillRect(0, 0, width, height)
  }

  ctx.drawImage(img, pad, pad, qrSize, qrSize)

  await drawCtaLabel(
    ctx,
    design,
    width / 2,
    pad + qrSize + captionGap + fontPx / 2,
    fontPx,
    sticker.textColor || design.foregroundColor || '#0f172a',
  )

  if (radius > 0) ctx.restore()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Export failed'))),
      mime,
      mime === 'image/jpeg' ? 0.92 : undefined,
    )
  })
}

async function composeWithTag(
  qrBlob: Blob,
  design: QRDesign,
  size: number,
  mime: 'image/png' | 'image/jpeg',
): Promise<Blob> {
  const sticker = design.sticker!
  const img = await createImageBitmap(qrBlob)
  const fontScale = stickerFontScale(design)
  const tagScale = stickerTagScale(design)
  const gap = stickerGapPx(design, size)
  const fontPx = Math.round(size * 0.055 * fontScale)
  const pillH = fontPx + Math.round(14 * tagScale)
  const band = pillH + gap
  const framePad = 16
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return qrBlob

  const position = sticker.position
  const above = position === 'above'
  const below = position === 'below' || position === 'branded'
  const circle = position === 'circle'
  const badge = position === 'badge'
  const border = position === 'border'
  const framed = circle || badge || border || position === 'branded'

  let width = size + (framed ? framePad * 2 : 0)
  let height = size + (above || below ? band : 0) + (framed ? framePad * 2 : 0)
  if (circle) {
    const diam = Math.max(width, height) + framePad
    width = diam
    height = diam
  }

  canvas.width = width
  canvas.height = height

  // Outer frame (optional decorative sticker chrome) — does not replace QR plate shape
  if (framed) {
    ctx.fillStyle = sticker.backgroundColor || '#0f172a'
    if (circle) {
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, width / 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      const outerRadius = badge ? 24 : border ? 16 : 12
      roundRect(ctx, 0, 0, width, height, outerRadius)
      ctx.fill()
    }
  } else if (mime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }

  let qrX = (width - size) / 2
  let qrY = 0
  if (above) {
    qrY = pillH + gap + (framed ? framePad : 0)
  } else if (framed) {
    qrY = framePad
  }
  if (circle) {
    qrX = (width - size) / 2
    qrY = (height - size) / 2 - (pillH + gap) * 0.25
  }

  drawQrPlate(ctx, design, qrX, qrY, size, img)

  // Measure CTA content (text + optional icon) for pill width
  const label = sticker.text || 'Scan Me'
  const iconSize = Math.max(12, Math.round(fontPx * 1.05))
  const iconGap = Math.max(4, Math.round(fontPx * 0.35))
  const hasIcon = Boolean(sticker.icon && sticker.icon !== 'none')
  ctx.font = `600 ${fontPx}px "IBM Plex Sans", system-ui, sans-serif`
  const textW = ctx.measureText(label).width
  const contentW = textW + (hasIcon ? iconSize + iconGap : 0)
  const pillPadX = Math.round(16 * tagScale)
  const pillW = contentW + pillPadX * 2
  const pillR = pillH / 2

  let pillX = (width - pillW) / 2
  let pillY = 0
  if (above || badge) {
    pillY = framed ? framePad : 0
  } else {
    pillY = qrY + size + gap
  }

  ctx.fillStyle = sticker.backgroundColor || '#0f172a'
  roundRect(ctx, pillX, pillY, pillW, pillH, pillR)
  ctx.fill()
  await drawCtaLabel(
    ctx,
    design,
    width / 2,
    pillY + pillH / 2,
    fontPx,
    sticker.textColor || '#ffffff',
  )

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Export failed'))),
      mime,
      mime === 'image/jpeg' ? 0.92 : undefined,
    )
  })
}

async function composeWithSticker(
  qrBlob: Blob,
  design: QRDesign,
  size: number,
  mime: 'image/png' | 'image/jpeg',
): Promise<Blob> {
  const sticker = design.sticker
  if (!sticker?.enabled) return qrBlob
  if (sticker.style === 'caption') {
    return composeCaption(qrBlob, design, size, mime)
  }
  return composeWithTag(qrBlob, design, size, mime)
}

export async function exportQr(options: {
  data: string
  design: QRDesign
  format: 'png' | 'svg' | 'jpg' | 'pdf'
  size?: number
  filename?: string
  qrCodeId?: string
}) {
  const size = options.size ?? 1024
  const filename = options.filename || `qraft-qr.${options.format}`
  const isCaption = options.design.sticker?.enabled && options.design.sticker.style === 'caption'
  const captionPad = isCaption ? scaledQuietZone(options.design, size) : 0
  const qrPixelSize = isCaption ? Math.max(32, size - captionPad * 2) : size
  const qr = await renderBaseQr(options.data, options.design, qrPixelSize, {
    // Plate inset supplies quiet zone in caption mode
    marginOverride: isCaption ? 0 : undefined,
  })

  function remember() {
    if (!options.qrCodeId) return
    void import('@/services/api').then(({ api }) =>
      api
        .recordExport({
          qrCodeId: options.qrCodeId!,
          format: options.format,
          fileName: filename,
        })
        .catch(() => undefined),
    )
  }

  if (options.format === 'svg' && !options.design.sticker?.enabled) {
    const raw = await qr.getRawData('svg')
    if (!raw) throw new Error('SVG export failed')
    const blob = raw instanceof Blob ? raw : new Blob([raw], { type: 'image/svg+xml' })
    downloadBlob(blob, filename.replace(/\.\w+$/, '.svg'))
    remember()
    return
  }

  const pngRaw = await qr.getRawData('png')
  if (!pngRaw) throw new Error('PNG export failed')
  const pngBlob = pngRaw instanceof Blob ? pngRaw : new Blob([pngRaw], { type: 'image/png' })

  if (options.format === 'svg') {
    const composed = await composeWithSticker(pngBlob, options.design, size, 'image/png')
    downloadBlob(composed, filename.replace(/\.\w+$/, '.png'))
    remember()
    return
  }

  if (options.format === 'png') {
    const composed = await composeWithSticker(pngBlob, options.design, size, 'image/png')
    downloadBlob(composed, filename.replace(/\.\w+$/, '.png'))
    remember()
    return
  }

  if (options.format === 'jpg') {
    const composed = await composeWithSticker(
      pngBlob,
      { ...options.design, transparentBackground: false },
      size,
      'image/jpeg',
    )
    downloadBlob(composed, filename.replace(/\.\w+$/, '.jpg'))
    remember()
    return
  }

  const composed = await composeWithSticker(pngBlob, options.design, size, 'image/png')
  const dataUrl = await blobToDataUrl(composed)
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [size + 48, size + 48],
  })
  pdf.addImage(dataUrl, 'PNG', 24, 24, size, size)
  pdf.save(filename.replace(/\.\w+$/, '.pdf'))
  remember()
}
