import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { badRequest, created, optionsResponse, serverError } from './_shared/response'
import { createStyleTemplate } from './_shared/style-templates'
import { createStyleTemplateSchema, parseBody } from './_shared/validation'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'POST') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const parsed = parseBody(event.body, createStyleTemplateSchema)
  if ('error' in parsed) return badRequest(parsed.error, parsed.details)

  try {
    const template = await createStyleTemplate({
      userId: auth.userId,
      name: parsed.data.name,
      design: parsed.data.design,
    })
    return created({ template })
  } catch (err) {
    console.error('style-template-create', err)
    return serverError('Could not create style template')
  }
}
