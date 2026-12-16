import type { Folder } from '../../../src/types'
import { SCHEMA_VERSION } from '../../../src/types'
import { listUserQrCodes, updateQrCode } from './qr'
import { getStorage } from './storage'
import { BLOB_STORES, keys } from './stores'

export async function listFolders(userId: string): Promise<Folder[]> {
  const storage = getStorage()
  const { keys: listed } = await storage.list(BLOB_STORES.qrFolders, {
    prefix: `users/${userId}/folders/`,
  })
  const folders: Folder[] = []
  for (const key of listed) {
    const folder = await storage.getJSON<Folder>(BLOB_STORES.qrFolders, key)
    if (folder && folder.userId === userId) folders.push(folder)
  }
  folders.sort((a, b) => a.name.localeCompare(b.name))
  return folders
}

export async function createFolder(input: {
  userId: string
  name: string
  description?: string
  color?: string
}): Promise<Folder> {
  const storage = getStorage()
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  const folder: Folder = {
    id,
    userId: input.userId,
    name: input.name.trim(),
    description: input.description?.trim() || undefined,
    color: input.color || '#2563eb',
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }
  await storage.setJSON(BLOB_STORES.qrFolders, keys.folder(input.userId, id), folder)
  return folder
}

export async function updateFolder(
  userId: string,
  folderId: string,
  patch: { name?: string; description?: string; color?: string },
): Promise<Folder> {
  const storage = getStorage()
  const existing = await storage.getJSON<Folder>(
    BLOB_STORES.qrFolders,
    keys.folder(userId, folderId),
  )
  if (!existing || existing.userId !== userId) throw new Error('NOT_FOUND')
  const next: Folder = {
    ...existing,
    updatedAt: new Date().toISOString(),
  }
  if (patch.name !== undefined) next.name = patch.name.trim()
  if (patch.description !== undefined) next.description = patch.description.trim() || undefined
  if (patch.color !== undefined) next.color = patch.color
  await storage.setJSON(BLOB_STORES.qrFolders, keys.folder(userId, folderId), next)
  return next
}

export async function deleteFolder(userId: string, folderId: string): Promise<void> {
  const storage = getStorage()
  const existing = await storage.getJSON<Folder>(
    BLOB_STORES.qrFolders,
    keys.folder(userId, folderId),
  )
  if (!existing || existing.userId !== userId) throw new Error('NOT_FOUND')

  const codes = await listUserQrCodes(userId)
  for (const qr of codes) {
    if (qr.folderId === folderId) {
      await updateQrCode(userId, qr.id, { folderId: null })
    }
  }
  await storage.delete(BLOB_STORES.qrFolders, keys.folder(userId, folderId))
}
