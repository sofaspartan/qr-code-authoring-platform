import type { Asset } from '../../../src/types'
import { SCHEMA_VERSION } from '../../../src/types'
import { getStorage } from './storage'
import { BLOB_STORES, keys } from './stores'

function mimeFromDataUrl(dataUrl: string): string {
  const match = /^data:([^;,]+)/.exec(dataUrl)
  return match?.[1] || 'image/png'
}

export async function listAssets(userId: string): Promise<Asset[]> {
  const storage = getStorage()
  const { keys: listed } = await storage.list(BLOB_STORES.qrAssets, {
    prefix: `users/${userId}/assets/`,
  })
  const assets: Asset[] = []
  for (const key of listed) {
    if (key.endsWith('/file')) continue
    const asset = await storage.getJSON<Asset>(BLOB_STORES.qrAssets, key)
    if (asset && asset.userId === userId) assets.push(asset)
  }
  assets.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return assets
}

export async function createAsset(input: {
  userId: string
  name: string
  dataUrl: string
}): Promise<Asset> {
  const storage = getStorage()
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  const mimeType = mimeFromDataUrl(input.dataUrl)
  const asset: Asset = {
    id,
    userId: input.userId,
    name: input.name.trim(),
    originalFilename: input.name.trim(),
    mimeType,
    fileSize: input.dataUrl.length,
    blobKey: keys.asset(input.userId, id),
    dataUrl: input.dataUrl,
    visibility: 'private',
    associatedQrIds: [],
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }
  await storage.setJSON(BLOB_STORES.qrAssets, keys.asset(input.userId, id), asset)
  return asset
}

export async function deleteAsset(userId: string, assetId: string): Promise<void> {
  const storage = getStorage()
  const existing = await storage.getJSON<Asset>(BLOB_STORES.qrAssets, keys.asset(userId, assetId))
  if (!existing || existing.userId !== userId) throw new Error('NOT_FOUND')
  await storage.delete(BLOB_STORES.qrAssets, keys.asset(userId, assetId))
}
