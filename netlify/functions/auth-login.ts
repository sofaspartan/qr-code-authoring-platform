import type { Handler } from '@netlify/functions'
import { authenticateUser, sessionCookie, toPublicUser } from './_shared/auth'
import { badRequest, ok, optionsResponse, unauthorized } from './_shared/response'
import { loginSchema, parseBody } from './_shared/validation'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'POST') return badRequest('Method not allowed')

  const parsed = parseBody(event.body, loginSchema)
  if ('error' in parsed) return badRequest(parsed.error, parsed.details)

  const result = await authenticateUser(parsed.data.email, parsed.data.password)
  if (!result) return unauthorized('Invalid email or password')

  return ok(
    { user: toPublicUser(result.profile) },
    { 'Set-Cookie': sessionCookie(result.token) },
  )
}
