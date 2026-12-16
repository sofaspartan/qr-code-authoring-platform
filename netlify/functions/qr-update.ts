import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { updateQrCode } from './_shared/qr'
import { badRequest, notFound, ok, optionsResponse, serverError } from './_shared/response'
import { parseBody, updateQrSchema } from './_shared/validation'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'PATCH' && event.httpMethod !== 'PUT') {
    return badRequest('Method not allowed')
  }

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id
  if (!id) return badRequest('Missing id')

  const parsed = parseBody(event.body, updateQrSchema)
  if ('error' in parsed) return badRequest(parsed.error, parsed.details)

  try {
    const qr = await updateQrCode(auth.userId, id, parsed.data)
    return ok({ qr })
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('QR code not found')
    if (err instanceof Error && err.message === 'INVALID_URL') {
      return badRequest('Destination must be a valid http or https URL')
    }
    console.error('qr-update', err)
    return serverError('Could not update QR code')
  }
}
