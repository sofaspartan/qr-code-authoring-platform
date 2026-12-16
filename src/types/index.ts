export type DestinationType =
  | 'url'
  | 'multi-link'
  | 'pdf'
  | 'image'
  | 'video'
  | 'gif'
  | 'cv'
  | 'file'

export type QRStatus = 'active' | 'paused' | 'archived'

export interface UserPreferences {
  timezone: string
  dateFormat: string
  defaultExportFormat: 'png' | 'svg' | 'pdf' | 'jpg'
  analyticsRetentionDays: number
}

export interface UserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  profileImage?: string
  createdAt: string
  updatedAt: string
  preferences: UserPreferences
  /** False until the account holder confirms they stored their recovery codes. */
  recoveryCodesAcknowledged?: boolean
  schemaVersion: number
}

/** Auth credentials stored separately from public profile fields. */
export interface UserAuthRecord {
  userId: string
  email: string
  passwordHash: string
  recoveryCodeHashes: string[]
  createdAt: string
  updatedAt: string
  schemaVersion: number
}

export interface UrlDestination {
  url: string
}

export type DotStyle =
  | 'square'
  | 'rounded'
  | 'dots'
  | 'rounded-dots'
  | 'classy'
  | 'classy-rounded'

export type EyeStyle = 'square' | 'extra-rounded' | 'dot'

export type BackgroundShape = 'square' | 'rounded'

export type StickerPosition = 'above' | 'below' | 'badge' | 'circle' | 'border' | 'branded'

/** tag = floating pill/badge; caption = text inside the QR plate below the modules */
export type StickerStyle = 'tag' | 'caption'

export interface QRDesign {
  foregroundColor: string
  backgroundColor: string
  eyeColor: string
  transparentBackground?: boolean
  /** Outer background plate: sharp square or rounded rectangle */
  backgroundShape?: BackgroundShape
  dotStyle: DotStyle
  eyeStyle: EyeStyle
  gradient?: {
    enabled: boolean
    startColor: string
    endColor: string
    direction: 'horizontal' | 'vertical' | 'diagonal'
  }
  /** When false, no center logo is rendered. Defaults on if a logo source exists. */
  logoEnabled?: boolean
  /** upload = logoDataUrl image; icon = curated Lucide set */
  logoMode?: 'upload' | 'icon'
  /** Phase 2: inline logo data URL. Asset library IDs come in Phase 4. */
  logoDataUrl?: string
  /** Lucide icon id when logoMode is "icon" */
  logoIcon?: string
  /** Stroke/fill color for icon logos */
  logoIconColor?: string
  logoAssetId?: string
  logoSize: number
  logoBackground?: string
  sticker?: {
    enabled: boolean
    text: string
    style: StickerStyle
    position: StickerPosition
    backgroundColor: string
    textColor: string
    /** Caption/tag text scale (1 = default). Typical range 0.7–1.6 */
    fontScale?: number
    /** Tag pill scale (1 = default). Typical range 0.7–1.6 */
    tagScale?: number
    /** Vertical space between the QR and the tag/caption (px at ~280 preview). */
    gap?: number
    /** Lucide icon id from curated CTA set, or "none" */
    icon?: string
    /** Place icon before or after the label text */
    iconPlacement?: 'before' | 'after'
  }
  exportPadding: number
}

export interface QRCodeRecord {
  id: string
  userId: string
  name: string
  description?: string
  shortCode: string
  destinationType: DestinationType
  destination: Record<string, unknown>
  folderId?: string
  tags: string[]
  design: QRDesign
  status: QRStatus
  createdAt: string
  updatedAt: string
  schemaVersion: number
}

export interface Folder {
  id: string
  userId: string
  name: string
  description?: string
  color?: string
  createdAt: string
  updatedAt: string
  schemaVersion: number
}

/** Reusable full QR look (colors, modules, logo, CTA, padding). */
export interface StyleTemplate {
  id: string
  userId: string
  name: string
  design: QRDesign
  createdAt: string
  updatedAt: string
  schemaVersion: number
}

export interface Asset {
  id: string
  userId: string
  name: string
  originalFilename: string
  mimeType: string
  fileSize: number
  blobKey: string
  /** Inline image used by the logo picker. */
  dataUrl?: string
  visibility: 'private' | 'public'
  description?: string
  associatedQrIds: string[]
  createdAt: string
  updatedAt: string
  schemaVersion: number
}

export interface ScanEvent {
  id: string
  qrCodeId: string
  userId: string
  timestamp: string
  visitorHash?: string
  country?: string
  region?: string
  city?: string
  deviceType?: string
  operatingSystem?: string
  browser?: string
  isBot: boolean
  isUnique: boolean
  schemaVersion: number
}

export interface EngagementEvent {
  id: string
  qrCodeId: string
  userId: string
  type: 'link_click' | 'contact_save' | 'file_download' | 'cv_visit'
  targetId?: string
  timestamp: string
  schemaVersion: number
}

export interface AnalyticsSummary {
  userId: string
  qrCodeId?: string
  folderId?: string
  period: string
  totalScans: number
  uniqueScans: number
  returningScans: number
  botScans: number
  engagements: number
  updatedAt: string
  schemaVersion: number
}

export interface ExportRecord {
  id: string
  userId: string
  qrCodeId?: string
  format: string
  fileName: string
  blobKey: string
  createdAt: string
  schemaVersion: number
}

export interface PublicUser {
  id: string
  email: string
  firstName: string
  lastName: string
  profileImage?: string
  preferences: UserPreferences
  createdAt?: string
  recoveryCodesAcknowledged: boolean
}

export const SCHEMA_VERSION = 1

export const DEFAULT_PREFERENCES: UserPreferences = {
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  dateFormat: 'MMM d, yyyy',
  defaultExportFormat: 'png',
  analyticsRetentionDays: 365,
}

export const DEFAULT_QR_DESIGN: QRDesign = {
  foregroundColor: '#0f172a',
  backgroundColor: '#ffffff',
  eyeColor: '#0f172a',
  backgroundShape: 'square',
  dotStyle: 'rounded',
  eyeStyle: 'extra-rounded',
  logoEnabled: false,
  logoMode: 'upload',
  logoIcon: 'none',
  logoIconColor: '#0f172a',
  logoSize: 0.2,
  logoBackground: '#ffffff',
  exportPadding: 16,
  sticker: {
    enabled: false,
    text: 'Scan Me',
    style: 'tag',
    position: 'below',
    backgroundColor: '#0f172a',
    textColor: '#ffffff',
    fontScale: 1,
    tagScale: 1,
    gap: 12,
    icon: 'none',
    iconPlacement: 'before',
  },
}
