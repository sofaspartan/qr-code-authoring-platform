import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { getUserQrCode } from './_shared/qr'
import { badRequest, notFound, ok, optionsResponse } from './_shared/response'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'GET') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id
  if (!id) return badRequest('Missing id')

  const qr = await getUserQrCode(auth.userId, id)
  if (!qr) return notFound('QR code not found')
  return ok({ qr })
}
