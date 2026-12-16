import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { duplicateQrCode } from './_shared/qr'
import { badRequest, created, notFound, optionsResponse, serverError } from './_shared/response'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'POST') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id
  if (!id) return badRequest('Missing id')

  try {
    const qr = await duplicateQrCode(auth.userId, id)
    return created({ qr })
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('QR code not found')
    console.error('qr-duplicate', err)
    return serverError('Could not duplicate QR code')
  }
}
