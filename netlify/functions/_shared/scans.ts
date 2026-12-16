import { createHash } from 'node:crypto'
import type { HandlerEvent } from '@netlify/functions'
import type { ScanEvent } from '../../../src/types'
import { SCHEMA_VERSION } from '../../../src/types'
import { getStorage } from './storage'
import { BLOB_STORES, keys } from './stores'

const BOT_PATTERN =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|headless|curl|wget|python-requests|scrapy/i

export function parseUserAgent(ua: string | undefined): {
  deviceType: string
  operatingSystem: string
  browser: string
  isBot: boolean
} {
  const value = ua || ''
  const isBot = BOT_PATTERN.test(value)
  let deviceType = 'desktop'
  if (/iPad|Tablet/i.test(value)) deviceType = 'tablet'
  else if (/Mobile|Android|iPhone/i.test(value)) deviceType = 'mobile'

  let operatingSystem = 'Unknown'
  if (/Windows/i.test(value)) operatingSystem = 'Windows'
  else if (/Mac OS X|Macintosh/i.test(value)) operatingSystem = 'macOS'
  else if (/Android/i.test(value)) operatingSystem = 'Android'
  else if (/iPhone|iPad|iOS/i.test(value)) operatingSystem = 'iOS'
  else if (/Linux/i.test(value)) operatingSystem = 'Linux'

  let browser = 'Unknown'
  if (/Edg\//i.test(value)) browser = 'Edge'
  else if (/Chrome\//i.test(value) && !/Edg\//i.test(value)) browser = 'Chrome'
  else if (/Safari\//i.test(value) && !/Chrome\//i.test(value)) browser = 'Safari'
  else if (/Firefox\//i.test(value)) browser = 'Firefox'

  return { deviceType, operatingSystem, browser, isBot }
}

export function visitorHashFromEvent(event: HandlerEvent): string {
  const cookie = event.headers.cookie || event.headers.Cookie || ''
  const match = cookie.match(/(?:^|;\s*)qraft_vid=([a-zA-Z0-9_-]+)/)
  if (match?.[1]) return match[1]

  const ip =
    event.headers['x-nf-client-connection-ip'] ||
    event.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    event.headers['client-ip'] ||
    'unknown'
  const ua = event.headers['user-agent'] || event.headers['User-Agent'] || ''
  return createHash('sha256').update(`${ip}|${ua}`).digest('hex').slice(0, 32)
}

export function newVisitorId(): string {
  return crypto.randomUUID().replace(/-/g, '')
}

export async function recordScan(input: {
  qrCodeId: string
  userId: string
  visitorHash: string
  userAgent?: string
  country?: string
}): Promise<ScanEvent> {
  const storage = getStorage()
  const parsed = parseUserAgent(input.userAgent)
  const eventId = crypto.randomUUID()
  const timestamp = new Date().toISOString()

  // Unique = first scan by this visitor for this QR (list prior events with same hash)
  const { keys: existingKeys } = await storage.list(BLOB_STORES.scanEvents, {
    prefix: `events/${input.qrCodeId}/`,
  })
  let seenBefore = false
  // Cap uniqueness check for very large histories
  const sample = existingKeys.slice(0, 500)
  for (const key of sample) {
    const prior = await storage.getJSON<ScanEvent>(BLOB_STORES.scanEvents, key)
    if (prior?.visitorHash === input.visitorHash) {
      seenBefore = true
      break
    }
  }

  const scan: ScanEvent = {
    id: eventId,
    qrCodeId: input.qrCodeId,
    userId: input.userId,
    timestamp,
    visitorHash: input.visitorHash,
    country: input.country,
    deviceType: parsed.deviceType,
    operatingSystem: parsed.operatingSystem,
    browser: parsed.browser,
    isBot: parsed.isBot,
    isUnique: !seenBefore && !parsed.isBot,
    schemaVersion: SCHEMA_VERSION,
  }

  await storage.setJSON(
    BLOB_STORES.scanEvents,
    keys.scanEvent(input.qrCodeId, eventId),
    scan,
  )
  return scan
}

export interface QrAnalytics {
  totalScans: number
  uniqueScans: number
  returningScans: number
  botScans: number
  humanScans: number
  last7Days: number
  byDevice: Record<string, number>
  byBrowser: Record<string, number>
  recent: ScanEvent[]
}

export async function getQrAnalytics(qrCodeId: string, userId: string): Promise<QrAnalytics> {
  const storage = getStorage()
  const { keys: listed } = await storage.list(BLOB_STORES.scanEvents, {
    prefix: `events/${qrCodeId}/`,
  })

  const events: ScanEvent[] = []
  for (const key of listed) {
    const event = await storage.getJSON<ScanEvent>(BLOB_STORES.scanEvents, key)
    if (event && event.userId === userId) events.push(event)
  }
  events.sort((a, b) => b.timestamp.localeCompare(a.timestamp))

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const byDevice: Record<string, number> = {}
  const byBrowser: Record<string, number> = {}
  let uniqueScans = 0
  let returningScans = 0
  let botScans = 0
  let last7Days = 0

  for (const e of events) {
    if (e.isBot) botScans++
    else {
      if (e.isUnique) uniqueScans++
      else returningScans++
      byDevice[e.deviceType || 'unknown'] = (byDevice[e.deviceType || 'unknown'] || 0) + 1
      byBrowser[e.browser || 'unknown'] = (byBrowser[e.browser || 'unknown'] || 0) + 1
    }
    if (new Date(e.timestamp).getTime() >= weekAgo) last7Days++
  }

  return {
    totalScans: events.length,
    uniqueScans,
    returningScans,
    botScans,
    humanScans: events.length - botScans,
    last7Days,
    byDevice,
    byBrowser,
    recent: events.slice(0, 25),
  }
}

export async function getAccountAnalytics(userId: string): Promise<{
  totalScans: number
  uniqueScans: number
  qrCount: number
}> {
  const storage = getStorage()
  const { keys: qrKeys } = await storage.list(BLOB_STORES.qrCodes, {
    prefix: `users/${userId}/qrcodes/`,
  })

  let totalScans = 0
  let uniqueScans = 0
  for (const key of qrKeys) {
    const record = await storage.getJSON<{ id: string; userId: string }>(
      BLOB_STORES.qrCodes,
      key,
    )
    if (!record || record.userId !== userId) continue
    const analytics = await getQrAnalytics(record.id, userId)
    totalScans += analytics.totalScans
    uniqueScans += analytics.uniqueScans
  }

  return { totalScans, uniqueScans, qrCount: qrKeys.length }
}
