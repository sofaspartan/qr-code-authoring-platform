import type { Handler } from '@netlify/functions'
import { clearSessionCookie } from './_shared/auth'
import { badRequest, ok, optionsResponse } from './_shared/response'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'POST') return badRequest('Method not allowed')

  return ok({ success: true }, { 'Set-Cookie': clearSessionCookie() })
}
