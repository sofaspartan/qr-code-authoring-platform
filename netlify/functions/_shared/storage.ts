import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { connectLambda, getStore } from '@netlify/blobs'
import type { BlobStoreName } from './stores'

/**
 * Hosted Netlify Functions pass Blobs credentials on the Lambda event,
 * not as process.env. Call this at the start of every handler that stores data.
 */
export function attachBlobsContext(event: {
  blobs?: string
  headers?: Record<string, string | undefined> | null
}): void {
  if (!event.blobs || !event.headers) {
    if (isHostedFunctionRuntime()) {
      console.error(
        '[storage] Netlify Blobs context missing on the request.',
        'keys:',
        Object.keys(event),
      )
    }
    return
  }
  const headers = event.headers
  const siteID = headers['x-nf-site-id'] || headers['X-Nf-Site-Id']
  const deployID = headers['x-nf-deploy-id'] || headers['X-Nf-Deploy-Id'] || ''
  if (!siteID) return
  try {
    connectLambda({
      blobs: event.blobs,
      headers: {
        'x-nf-site-id': siteID,
        'x-nf-deploy-id': deployID,
      },
    })
  } catch (err) {
    console.error('[storage] Could not attach Netlify Blobs context', err)
  }
}

/**
 * Storage adapter interface — swap Netlify Blobs for Postgres later
 * without rewriting service call sites.
 */
export interface StorageAdapter {
  getJSON<T>(store: BlobStoreName, key: string): Promise<T | null>
  setJSON(store: BlobStoreName, key: string, value: unknown): Promise<void>
  delete(store: BlobStoreName, key: string): Promise<void>
  list(
    store: BlobStoreName,
    options?: { prefix?: string },
  ): Promise<{ keys: string[] }>
  getBytes(store: BlobStoreName, key: string): Promise<ArrayBuffer | null>
  setBytes(
    store: BlobStoreName,
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    contentType?: string,
  ): Promise<void>
}

class NetlifyBlobsAdapter implements StorageAdapter {
  private store(name: BlobStoreName) {
    return getStore(name)
  }

  async getJSON<T>(store: BlobStoreName, key: string): Promise<T | null> {
    const value = await this.store(store).get(key, { type: 'json' })
    return (value as T) ?? null
  }

  async setJSON(store: BlobStoreName, key: string, value: unknown): Promise<void> {
    await this.store(store).setJSON(key, value)
  }

  async delete(store: BlobStoreName, key: string): Promise<void> {
    await this.store(store).delete(key)
  }

  async list(
    store: BlobStoreName,
    options?: { prefix?: string },
  ): Promise<{ keys: string[] }> {
    const result = await this.store(store).list({ prefix: options?.prefix })
    return { keys: result.blobs.map((b) => b.key) }
  }

  async getBytes(store: BlobStoreName, key: string): Promise<ArrayBuffer | null> {
    const value = await this.store(store).get(key, { type: 'arrayBuffer' })
    return value ?? null
  }

  async setBytes(
    store: BlobStoreName,
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    contentType?: string,
  ): Promise<void> {
    await this.store(store).set(key, value, {
      metadata: contentType ? { contentType } : undefined,
    })
  }
}

/**
 * Local filesystem backend for unlinked `netlify dev` / offline work.
 * Data lives in `.data/blobs/<store>/...` (gitignored).
 */
class LocalFileAdapter implements StorageAdapter {
  private root = path.join(process.cwd(), '.data', 'blobs')

  private filePath(store: BlobStoreName, key: string) {
    const safe = key.replace(/\.\./g, '_')
    return path.join(this.root, store, safe)
  }

  private async ensureDir(file: string) {
    await mkdir(path.dirname(file), { recursive: true })
  }

  async getJSON<T>(store: BlobStoreName, key: string): Promise<T | null> {
    try {
      const raw = await readFile(this.filePath(store, key), 'utf8')
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  }

  async setJSON(store: BlobStoreName, key: string, value: unknown): Promise<void> {
    const file = this.filePath(store, key)
    await this.ensureDir(file)
    await writeFile(file, JSON.stringify(value), 'utf8')
  }

  async delete(store: BlobStoreName, key: string): Promise<void> {
    try {
      await rm(this.filePath(store, key), { force: true })
    } catch {
      // ignore
    }
  }

  async list(
    store: BlobStoreName,
    options?: { prefix?: string },
  ): Promise<{ keys: string[] }> {
    const base = path.join(this.root, store)
    const keys: string[] = []

    async function walk(dir: string, relative: string) {
      let entries
      try {
        entries = await readdir(dir, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        const rel = relative ? `${relative}/${entry.name}` : entry.name
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          await walk(full, rel)
        } else if (!options?.prefix || rel.startsWith(options.prefix)) {
          keys.push(rel)
        }
      }
    }

    await walk(base, '')
    return { keys }
  }

  async getBytes(store: BlobStoreName, key: string): Promise<ArrayBuffer | null> {
    try {
      const buf = await readFile(this.filePath(store, key))
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
    } catch {
      return null
    }
  }

  async setBytes(
    store: BlobStoreName,
    key: string,
    value: ArrayBuffer | Uint8Array | string,
  ): Promise<void> {
    const file = this.filePath(store, key)
    await this.ensureDir(file)
    if (typeof value === 'string') {
      await writeFile(file, value)
    } else if (value instanceof Uint8Array) {
      await writeFile(file, value)
    } else {
      await writeFile(file, Buffer.from(value))
    }
  }
}

function isHostedFunctionRuntime(): boolean {
  // `netlify dev` sets NETLIFY_DEV and should keep the local file adapter.
  if (process.env.NETLIFY_DEV === 'true') return false
  // Hosted Netlify Functions run on Lambda. NETLIFY=true is set for builds,
  // not reliably inside the function runtime, so also detect Lambda itself.
  return Boolean(
    process.env.NETLIFY === 'true' ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.LAMBDA_TASK_ROOT,
  )
}

function createDefaultAdapter(): StorageAdapter {
  const forceBlobs = process.env.USE_NETLIFY_BLOBS === 'true'
  const forceLocal = process.env.USE_LOCAL_STORAGE === 'true'

  if (!forceLocal && (forceBlobs || isHostedFunctionRuntime())) {
    return new NetlifyBlobsAdapter()
  }

  console.info(
    '[storage] Using local filesystem adapter (.data/blobs). Set USE_NETLIFY_BLOBS=true to use Netlify Blobs in dev.',
  )
  return new LocalFileAdapter()
}

let adapter: StorageAdapter = createDefaultAdapter()

export function getStorage(): StorageAdapter {
  return adapter
}

/** Test / future migration hook */
export function setStorageAdapter(next: StorageAdapter): void {
  adapter = next
}
