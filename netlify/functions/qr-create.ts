import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { createQrCode } from './_shared/qr'
import { badRequest, created, optionsResponse, serverError } from './_shared/response'
import { createQrSchema, parseBody } from './_shared/validation'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'POST') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const parsed = parseBody(event.body, createQrSchema)
  if ('error' in parsed) return badRequest(parsed.error, parsed.details)

  try {
    const qr = await createQrCode({
      userId: auth.userId,
      name: parsed.data.name,
      description: parsed.data.description,
      destinationUrl: parsed.data.destinationUrl,
      design: parsed.data.design,
      tags: parsed.data.tags,
      folderId: parsed.data.folderId,
    })
    return created({ qr })
  } catch (err) {
    if (err instanceof Error && err.message === 'INVALID_URL') {
      return badRequest('Destination must be a valid http or https URL')
    }
    console.error('qr-create', err)
    return serverError('Could not create QR code')
  }
}
