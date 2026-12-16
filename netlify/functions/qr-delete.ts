import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { deleteQrCode } from './_shared/qr'
import { badRequest, notFound, ok, optionsResponse, serverError } from './_shared/response'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'DELETE' && event.httpMethod !== 'POST') {
    return badRequest('Method not allowed')
  }

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id
  if (!id) return badRequest('Missing id')

  try {
    await deleteQrCode(auth.userId, id)
    return ok({ success: true })
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('QR code not found')
    console.error('qr-delete', err)
    return serverError('Could not delete QR code')
  }
}
