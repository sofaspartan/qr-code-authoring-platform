import type { Handler } from '@netlify/functions'
import { createUserAccount, sessionCookie, toPublicUser } from './_shared/auth'
import { badRequest, conflict, created, optionsResponse, serverError } from './_shared/response'
import { parseBody, registerSchema } from './_shared/validation'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'POST') return badRequest('Method not allowed')

  const parsed = parseBody(event.body, registerSchema)
  if ('error' in parsed) return badRequest(parsed.error, parsed.details)

  try {
    const { profile, recoveryCodes, token } = await createUserAccount({
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      password: parsed.data.password,
    })

    return created(
      {
        user: toPublicUser(profile),
        recoveryCodes,
        message:
          'Account created. Save your recovery codes now — they are the only way to reset your password.',
      },
      { 'Set-Cookie': sessionCookie(token) },
    )
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_TAKEN') {
      return conflict('An account with this email already exists')
    }
    console.error('auth-register', err)
    return serverError('Could not create account')
  }
}
