import type { Handler } from '@netlify/functions'
import { createAsset, deleteAsset, listAssets } from './_shared/assets'
import { requireAuth } from './_shared/auth'
import {
  badRequest,
  created,
  noContent,
  notFound,
  ok,
  optionsResponse,
  serverError,
} from './_shared/response'
import { attachBlobsContext } from './_shared/storage'
import { assetCreateSchema, parseBody } from './_shared/validation'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id

  try {
    if (event.httpMethod === 'GET') {
      const items = await listAssets(auth.userId)
      return ok({ items })
    }

    if (event.httpMethod === 'POST') {
      const parsed = parseBody(event.body, assetCreateSchema)
      if ('error' in parsed) return badRequest(parsed.error, parsed.details)
      const asset = await createAsset({ userId: auth.userId, ...parsed.data })
      return created({ asset })
    }

    if (event.httpMethod === 'DELETE') {
      if (!id) return badRequest('Asset id is required')
      await deleteAsset(auth.userId, id)
      return noContent()
    }

    return badRequest('Method not allowed')
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('Asset not found')
    console.error('assets', err)
    return serverError('Could not update assets')
  }
}
