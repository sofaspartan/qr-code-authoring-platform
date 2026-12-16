import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { badRequest, notFound, ok, optionsResponse, serverError } from './_shared/response'
import { deleteStyleTemplate } from './_shared/style-templates'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'DELETE') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id
  if (!id) return badRequest('Template id is required')

  try {
    await deleteStyleTemplate(auth.userId, id)
    return ok({ success: true })
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('Template not found')
    console.error('style-template-delete', err)
    return serverError('Could not delete style template')
  }
}
