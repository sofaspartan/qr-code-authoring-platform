import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { badRequest, notFound, ok, optionsResponse, serverError } from './_shared/response'
import { updateStyleTemplate } from './_shared/style-templates'
import { parseBody, updateStyleTemplateSchema } from './_shared/validation'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'PATCH') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id
  if (!id) return badRequest('Template id is required')

  const parsed = parseBody(event.body, updateStyleTemplateSchema)
  if ('error' in parsed) return badRequest(parsed.error, parsed.details)
  if (!parsed.data.name && !parsed.data.design) {
    return badRequest('Provide a name and/or design to update')
  }

  try {
    const template = await updateStyleTemplate(auth.userId, id, parsed.data)
    return ok({ template })
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('Template not found')
    if (err instanceof Error && err.message === 'INVALID_NAME') {
      return badRequest('Name is required')
    }
    console.error('style-template-update', err)
    return serverError('Could not update style template')
  }
}
