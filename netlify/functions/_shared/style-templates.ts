import type { QRDesign, StyleTemplate } from '../../../src/types'
import { SCHEMA_VERSION } from '../../../src/types'
import { getStorage } from './storage'
import { BLOB_STORES, keys } from './stores'

export function cloneDesign(design: QRDesign): QRDesign {
  return JSON.parse(JSON.stringify(design)) as QRDesign
}

export async function listStyleTemplates(userId: string): Promise<StyleTemplate[]> {
  const storage = getStorage()
  const { keys: listed } = await storage.list(BLOB_STORES.styleTemplates, {
    prefix: `users/${userId}/style-templates/`,
  })
  const items: StyleTemplate[] = []
  for (const key of listed) {
    const record = await storage.getJSON<StyleTemplate>(BLOB_STORES.styleTemplates, key)
    if (record) items.push(record)
  }
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function getStyleTemplate(
  userId: string,
  templateId: string,
): Promise<StyleTemplate | null> {
  return getStorage().getJSON<StyleTemplate>(
    BLOB_STORES.styleTemplates,
    keys.styleTemplate(userId, templateId),
  )
}

export async function createStyleTemplate(input: {
  userId: string
  name: string
  design: QRDesign
}): Promise<StyleTemplate> {
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  const record: StyleTemplate = {
    id,
    userId: input.userId,
    name: input.name.trim(),
    design: cloneDesign(input.design),
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }
  await getStorage().setJSON(
    BLOB_STORES.styleTemplates,
    keys.styleTemplate(input.userId, id),
    record,
  )
  return record
}

export async function updateStyleTemplate(
  userId: string,
  templateId: string,
  patch: { name?: string; design?: QRDesign },
): Promise<StyleTemplate> {
  const existing = await getStyleTemplate(userId, templateId)
  if (!existing) throw new Error('NOT_FOUND')

  const next: StyleTemplate = {
    ...existing,
    name: patch.name !== undefined ? patch.name.trim() : existing.name,
    design: patch.design !== undefined ? cloneDesign(patch.design) : existing.design,
    updatedAt: new Date().toISOString(),
  }
  if (!next.name) throw new Error('INVALID_NAME')

  await getStorage().setJSON(
    BLOB_STORES.styleTemplates,
    keys.styleTemplate(userId, templateId),
    next,
  )
  return next
}

export async function deleteStyleTemplate(userId: string, templateId: string): Promise<void> {
  const existing = await getStyleTemplate(userId, templateId)
  if (!existing) throw new Error('NOT_FOUND')
  await getStorage().delete(BLOB_STORES.styleTemplates, keys.styleTemplate(userId, templateId))
}
