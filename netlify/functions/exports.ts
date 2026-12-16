import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { createExport, listExports } from './_shared/exports'
import {
  badRequest,
  created,
  notFound,
  ok,
  optionsResponse,
  serverError,
} from './_shared/response'
import { attachBlobsContext } from './_shared/storage'
import { exportCreateSchema, parseBody } from './_shared/validation'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  try {
    if (event.httpMethod === 'GET') {
      const items = await listExports(auth.userId)
      return ok({ items })
    }

    if (event.httpMethod === 'POST') {
      const parsed = parseBody(event.body, exportCreateSchema)
      if ('error' in parsed) return badRequest(parsed.error, parsed.details)
      const record = await createExport({ userId: auth.userId, ...parsed.data })
      return created({ export: record })
    }

    return badRequest('Method not allowed')
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('QR code not found')
    console.error('exports', err)
    return serverError('Could not update exports')
  }
}
