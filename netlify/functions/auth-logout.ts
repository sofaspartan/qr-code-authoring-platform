import type { Handler } from '@netlify/functions'
import { clearSessionCookie } from './_shared/auth'
import { badRequest, ok, optionsResponse } from './_shared/response'

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'POST') return badRequest('Method not allowed')

  return ok({ success: true }, { 'Set-Cookie': clearSessionCookie() })
}
