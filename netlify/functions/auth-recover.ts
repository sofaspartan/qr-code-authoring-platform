import type { Handler } from '@netlify/functions'
import { recoverWithCode, sessionCookie, toPublicUser } from './_shared/auth'
import { badRequest, ok, optionsResponse, unauthorized } from './_shared/response'
import { parseBody, recoverSchema } from './_shared/validation'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'POST') return badRequest('Method not allowed')

  const parsed = parseBody(event.body, recoverSchema)
  if ('error' in parsed) return badRequest(parsed.error, parsed.details)

  const result = await recoverWithCode({
    email: parsed.data.email,
    recoveryCode: parsed.data.recoveryCode,
    newPassword: parsed.data.newPassword,
  })

  if (!result) {
    return unauthorized('Invalid email or recovery code')
  }

  return ok(
    {
      user: toPublicUser(result.profile),
      remainingCodes: result.remainingCodes,
      message:
        result.remainingCodes === 0
          ? 'Password updated. You have no recovery codes left — generate new ones in Settings soon.'
          : `Password updated. ${result.remainingCodes} recovery code(s) remaining.`,
    },
    { 'Set-Cookie': sessionCookie(result.token) },
  )
}
