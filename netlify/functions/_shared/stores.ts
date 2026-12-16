/**
 * Named Netlify Blob stores used by the platform.
 * Keep structured data and file bytes in separate stores for clearer migration later.
 */
export const BLOB_STORES = {
  userProfiles: 'user-profiles',
  qrCodes: 'qr-codes',
  qrFolders: 'qr-folders',
  qrAssets: 'qr-assets',
  styleTemplates: 'style-templates',
  qrExports: 'qr-exports',
  scanEvents: 'scan-events',
  engagementEvents: 'engagement-events',
  analyticsSummaries: 'analytics-summaries',
  qrIndexes: 'qr-indexes',
} as const

export type BlobStoreName = (typeof BLOB_STORES)[keyof typeof BLOB_STORES]

export const keys = {
  profile: (userId: string) => `users/${userId}/profile`,
  auth: (userId: string) => `users/${userId}/auth`,
  emailIndex: (email: string) => `indexes/email/${email.toLowerCase()}`,
  qrCode: (userId: string, qrCodeId: string) => `users/${userId}/qrcodes/${qrCodeId}`,
  qrByShortCode: (shortCode: string) => `indexes/shortcode/${shortCode}`,
  folder: (userId: string, folderId: string) => `users/${userId}/folders/${folderId}`,
  asset: (userId: string, assetId: string) => `users/${userId}/assets/${assetId}`,
  assetFile: (userId: string, assetId: string) => `users/${userId}/assets/${assetId}/file`,
  styleTemplate: (userId: string, templateId: string) =>
    `users/${userId}/style-templates/${templateId}`,
  exportMeta: (userId: string, exportId: string) => `users/${userId}/exports/${exportId}`,
  scanEvent: (qrCodeId: string, eventId: string) => `events/${qrCodeId}/${eventId}`,
  engagementEvent: (qrCodeId: string, eventId: string) => `engagement/${qrCodeId}/${eventId}`,
  analytics: (userId: string, scope: string, period: string) =>
    `analytics/${userId}/${scope}/${period}`,
}
