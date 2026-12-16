import type { QRDesign } from '@/types'
import { lucideIconToDataUrl } from '@/lib/cta-icons'

/** Whether a center logo should be drawn for this design. */
export function isLogoEnabled(design: QRDesign): boolean {
  if (design.logoEnabled === false) return false
  if (design.logoEnabled === true) return true
  // Legacy records: treat existing upload as enabled
  return Boolean(design.logoDataUrl)
}

export function resolveLogoMode(design: QRDesign): 'upload' | 'icon' {
  if (design.logoMode === 'icon' || design.logoMode === 'upload') return design.logoMode
  if (design.logoIcon && design.logoIcon !== 'none') return 'icon'
  return 'upload'
}

/** Resolve the image URL used by qr-code-styling for the center logo. */
export function resolveLogoImage(design: QRDesign): string | undefined {
  if (!isLogoEnabled(design)) return undefined

  const mode = resolveLogoMode(design)
  if (mode === 'icon') {
    if (!design.logoIcon || design.logoIcon === 'none') return undefined
    return (
      lucideIconToDataUrl(
        design.logoIcon,
        design.logoIconColor || design.foregroundColor || '#0f172a',
        128,
        { background: design.logoBackground || '#ffffff' },
      ) || undefined
    )
  }

  return design.logoDataUrl || undefined
}
