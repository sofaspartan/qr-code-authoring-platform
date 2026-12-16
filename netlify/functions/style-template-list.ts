import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { badRequest, ok, optionsResponse, serverError } from './_shared/response'
import { listStyleTemplates } from './_shared/style-templates'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'GET') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  try {
    const items = await listStyleTemplates(auth.userId)
    return ok({ items })
  } catch (err) {
    console.error('style-template-list', err)
    return serverError('Could not list style templates')
  }
}
