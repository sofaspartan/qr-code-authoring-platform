import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Download,
  ExternalLink,
  Eye,
  Gift,
  Globe,
  Heart,
  Home,
  Info,
  Link2,
  Mail,
  MapPin,
  Menu,
  Phone,
  Play,
  QrCode,
  ScanLine,
  Search,
  Share2,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Star,
  Ticket,
  UtensilsCrossed,
  Wifi,
  Zap,
} from 'lucide-react'

export type CtaIconId =
  | 'none'
  | 'ScanLine'
  | 'QrCode'
  | 'Smartphone'
  | 'Link2'
  | 'ExternalLink'
  | 'Download'
  | 'ArrowRight'
  | 'Play'
  | 'Eye'
  | 'Info'
  | 'Heart'
  | 'Star'
  | 'MapPin'
  | 'Globe'
  | 'Mail'
  | 'Phone'
  | 'ShoppingCart'
  | 'UtensilsCrossed'
  | 'Menu'
  | 'BookOpen'
  | 'Share2'
  | 'Check'
  | 'Sparkles'
  | 'Zap'
  | 'Camera'
  | 'Wifi'
  | 'Ticket'
  | 'Gift'
  | 'Calendar'
  | 'Home'
  | 'Search'

export type CtaIconPlacement = 'before' | 'after'

export const CTA_ICON_OPTIONS: ReadonlyArray<{
  id: CtaIconId
  label: string
  Icon?: LucideIcon
}> = [
  { id: 'none', label: 'None' },
  { id: 'ScanLine', label: 'Scan', Icon: ScanLine },
  { id: 'QrCode', label: 'QR', Icon: QrCode },
  { id: 'Smartphone', label: 'Phone', Icon: Smartphone },
  { id: 'Link2', label: 'Link', Icon: Link2 },
  { id: 'ExternalLink', label: 'Open', Icon: ExternalLink },
  { id: 'Download', label: 'Download', Icon: Download },
  { id: 'ArrowRight', label: 'Arrow', Icon: ArrowRight },
  { id: 'Play', label: 'Play', Icon: Play },
  { id: 'Eye', label: 'View', Icon: Eye },
  { id: 'Info', label: 'Info', Icon: Info },
  { id: 'Heart', label: 'Heart', Icon: Heart },
  { id: 'Star', label: 'Star', Icon: Star },
  { id: 'MapPin', label: 'Location', Icon: MapPin },
  { id: 'Globe', label: 'Web', Icon: Globe },
  { id: 'Mail', label: 'Email', Icon: Mail },
  { id: 'Phone', label: 'Call', Icon: Phone },
  { id: 'ShoppingCart', label: 'Shop', Icon: ShoppingCart },
  { id: 'UtensilsCrossed', label: 'Menu', Icon: UtensilsCrossed },
  { id: 'Menu', label: 'List', Icon: Menu },
  { id: 'BookOpen', label: 'Read', Icon: BookOpen },
  { id: 'Share2', label: 'Share', Icon: Share2 },
  { id: 'Check', label: 'Check', Icon: Check },
  { id: 'Sparkles', label: 'Sparkle', Icon: Sparkles },
  { id: 'Zap', label: 'Zap', Icon: Zap },
  { id: 'Camera', label: 'Camera', Icon: Camera },
  { id: 'Wifi', label: 'Wi‑Fi', Icon: Wifi },
  { id: 'Ticket', label: 'Ticket', Icon: Ticket },
  { id: 'Gift', label: 'Gift', Icon: Gift },
  { id: 'Calendar', label: 'Event', Icon: Calendar },
  { id: 'Home', label: 'Home', Icon: Home },
  { id: 'Search', label: 'Search', Icon: Search },
]

const ICON_MAP = Object.fromEntries(
  CTA_ICON_OPTIONS.filter((o) => o.Icon).map((o) => [o.id, o.Icon!]),
) as Record<Exclude<CtaIconId, 'none'>, LucideIcon>

export function getCtaIcon(id: string | undefined): LucideIcon | null {
  if (!id || id === 'none') return null
  return ICON_MAP[id as Exclude<CtaIconId, 'none'>] ?? null
}

export function isCtaIconId(value: string): value is CtaIconId {
  return CTA_ICON_OPTIONS.some((o) => o.id === value)
}

function renderLucideSvg(
  iconId: string,
  color: string,
  pixelSize: number,
  options?: { background?: string; padded?: boolean },
): string | null {
  const Icon = getCtaIcon(iconId)
  if (!Icon) return null

  const inset = options?.padded ? Math.round(pixelSize * 0.22) : 0
  const iconPx = Math.max(8, pixelSize - inset * 2)
  const iconSvg = renderToStaticMarkup(
    createElement(Icon, {
      size: iconPx,
      color,
      strokeWidth: 2.25,
      absoluteStrokeWidth: false,
    }),
  )

  if (!options?.background && !options?.padded) {
    return iconSvg
  }

  const bg = options.background || '#ffffff'
  const radius = Math.round(pixelSize * 0.22)
  // Embed lucide svg centered on a rounded plate for QR center logos
  const inner = iconSvg
    .replace(/<svg([^>]*)>/, (_, attrs: string) => {
      const cleaned = attrs
        .replace(/\swidth="[^"]*"/, '')
        .replace(/\sheight="[^"]*"/, '')
      return `<svg${cleaned} width="${iconPx}" height="${iconPx}" x="${inset}" y="${inset}">`
    })

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${pixelSize} ${pixelSize}">
  <rect width="${pixelSize}" height="${pixelSize}" rx="${radius}" fill="${bg}"/>
  ${inner}
</svg>`
}

/** Sync data-URL for use as a QR center logo. */
export function lucideIconToDataUrl(
  iconId: string,
  color: string,
  pixelSize = 128,
  options?: { background?: string },
): string | null {
  const svg = renderLucideSvg(iconId, color, pixelSize, {
    background: options?.background ?? '#ffffff',
    padded: true,
  })
  if (!svg) return null
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** Render a Lucide icon to a canvas-drawable HTMLImageElement. */
export async function lucideIconToImage(
  iconId: string,
  color: string,
  pixelSize: number,
): Promise<HTMLImageElement | null> {
  const svg = renderLucideSvg(iconId, color, pixelSize)
  if (!svg) return null

  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}
