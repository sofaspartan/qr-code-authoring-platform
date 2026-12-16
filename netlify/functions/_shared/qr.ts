import type { QRCodeRecord, QRDesign, QRStatus } from '../../../src/types'
import { DEFAULT_QR_DESIGN, SCHEMA_VERSION } from '../../../src/types'
import { getStorage } from './storage'
import { BLOB_STORES, keys } from './stores'

const SHORT_ALPHABET = 'abcdefghijkmnopqrstuvwxyz23456789'

export function generateShortCode(length = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  let out = ''
  for (const b of bytes) {
    out += SHORT_ALPHABET[b % SHORT_ALPHABET.length]
  }
  return out
}

export function normalizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  let candidate = trimmed
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`
  }
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.toString()
  } catch {
    return null
  }
}

export async function listUserQrCodes(userId: string): Promise<QRCodeRecord[]> {
  const storage = getStorage()
  const { keys: listed } = await storage.list(BLOB_STORES.qrCodes, {
    prefix: `users/${userId}/qrcodes/`,
  })
  const records: QRCodeRecord[] = []
  for (const key of listed) {
    const record = await storage.getJSON<QRCodeRecord>(BLOB_STORES.qrCodes, key)
    if (record && record.userId === userId) records.push(record)
  }
  records.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return records
}

export async function getUserQrCode(
  userId: string,
  qrCodeId: string,
): Promise<QRCodeRecord | null> {
  const record = await getStorage().getJSON<QRCodeRecord>(
    BLOB_STORES.qrCodes,
    keys.qrCode(userId, qrCodeId),
  )
  if (!record || record.userId !== userId) return null
  return record
}

export async function resolveByShortCode(
  shortCode: string,
): Promise<{ record: QRCodeRecord; userId: string } | null> {
  const storage = getStorage()
  const index = await storage.getJSON<{ userId: string; qrCodeId: string }>(
    BLOB_STORES.qrIndexes,
    keys.qrByShortCode(shortCode),
  )
  if (!index) return null
  const record = await storage.getJSON<QRCodeRecord>(
    BLOB_STORES.qrCodes,
    keys.qrCode(index.userId, index.qrCodeId),
  )
  if (!record) return null
  return { record, userId: index.userId }
}

export async function createQrCode(input: {
  userId: string
  name: string
  description?: string
  destinationUrl: string
  design?: Partial<QRDesign>
  tags?: string[]
  folderId?: string
}): Promise<QRCodeRecord> {
  const storage = getStorage()
  const url = normalizeHttpUrl(input.destinationUrl)
  if (!url) throw new Error('INVALID_URL')

  let shortCode = generateShortCode()
  for (let i = 0; i < 5; i++) {
    const existing = await storage.getJSON(BLOB_STORES.qrIndexes, keys.qrByShortCode(shortCode))
    if (!existing) break
    shortCode = generateShortCode()
  }

  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  const design: QRDesign = {
    ...DEFAULT_QR_DESIGN,
    ...input.design,
    sticker: {
      ...DEFAULT_QR_DESIGN.sticker!,
      ...input.design?.sticker,
    },
  }

  const record: QRCodeRecord = {
    id,
    userId: input.userId,
    name: input.name.trim(),
    description: input.description?.trim() || undefined,
    shortCode,
    destinationType: 'url',
    destination: { url },
    folderId: input.folderId,
    tags: input.tags || [],
    design,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  await storage.setJSON(BLOB_STORES.qrCodes, keys.qrCode(input.userId, id), record)
  await storage.setJSON(BLOB_STORES.qrIndexes, keys.qrByShortCode(shortCode), {
    userId: input.userId,
    qrCodeId: id,
    shortCode,
  })

  return record
}

export async function updateQrCode(
  userId: string,
  qrCodeId: string,
  patch: {
    name?: string
    description?: string | null
    destinationUrl?: string
    design?: QRDesign
    tags?: string[]
    folderId?: string | null
    status?: QRStatus
  },
): Promise<QRCodeRecord> {
  const storage = getStorage()
  const existing = await getUserQrCode(userId, qrCodeId)
  if (!existing) throw new Error('NOT_FOUND')

  const next: QRCodeRecord = {
    ...existing,
    updatedAt: new Date().toISOString(),
  }

  if (patch.name !== undefined) next.name = patch.name.trim()
  if (patch.description !== undefined) {
    next.description = patch.description?.trim() || undefined
  }
  if (patch.destinationUrl !== undefined) {
    const url = normalizeHttpUrl(patch.destinationUrl)
    if (!url) throw new Error('INVALID_URL')
    next.destination = { url }
    next.destinationType = 'url'
  }
  if (patch.design !== undefined) next.design = patch.design
  if (patch.tags !== undefined) next.tags = patch.tags
  if (patch.folderId !== undefined) next.folderId = patch.folderId || undefined
  if (patch.status !== undefined) next.status = patch.status

  // shortCode never changes — permanent public URL
  await storage.setJSON(BLOB_STORES.qrCodes, keys.qrCode(userId, qrCodeId), next)
  return next
}

export async function deleteQrCode(userId: string, qrCodeId: string): Promise<void> {
  const storage = getStorage()
  const existing = await getUserQrCode(userId, qrCodeId)
  if (!existing) throw new Error('NOT_FOUND')
  await storage.delete(BLOB_STORES.qrCodes, keys.qrCode(userId, qrCodeId))
  await storage.delete(BLOB_STORES.qrIndexes, keys.qrByShortCode(existing.shortCode))
}

export async function duplicateQrCode(
  userId: string,
  qrCodeId: string,
): Promise<QRCodeRecord> {
  const existing = await getUserQrCode(userId, qrCodeId)
  if (!existing) throw new Error('NOT_FOUND')
  const url = String(existing.destination.url || '')
  return createQrCode({
    userId,
    name: `${existing.name} (copy)`,
    description: existing.description,
    destinationUrl: url,
    design: existing.design,
    tags: existing.tags,
    folderId: existing.folderId,
  })
}
