import type { ExportRecord } from '../../../src/types'
import { SCHEMA_VERSION } from '../../../src/types'
import { getUserQrCode } from './qr'
import { getStorage } from './storage'
import { BLOB_STORES, keys } from './stores'

export async function listExports(userId: string): Promise<ExportRecord[]> {
  const storage = getStorage()
  const { keys: listed } = await storage.list(BLOB_STORES.qrExports, {
    prefix: `users/${userId}/exports/`,
  })
  const records: ExportRecord[] = []
  for (const key of listed) {
    const record = await storage.getJSON<ExportRecord>(BLOB_STORES.qrExports, key)
    if (record && record.userId === userId) records.push(record)
  }
  records.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return records.slice(0, 100)
}

export async function createExport(input: {
  userId: string
  qrCodeId: string
  format: string
  fileName: string
}): Promise<ExportRecord> {
  const qr = await getUserQrCode(input.userId, input.qrCodeId)
  if (!qr) throw new Error('NOT_FOUND')

  const storage = getStorage()
  const id = crypto.randomUUID()
  const record: ExportRecord = {
    id,
    userId: input.userId,
    qrCodeId: input.qrCodeId,
    format: input.format,
    fileName: input.fileName,
    blobKey: 'client',
    createdAt: new Date().toISOString(),
    schemaVersion: SCHEMA_VERSION,
  }
  await storage.setJSON(BLOB_STORES.qrExports, keys.exportMeta(input.userId, id), record)
  return record
}
