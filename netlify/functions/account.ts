import type { Handler } from '@netlify/functions'
import {
  acknowledgeRecoveryCodes,
  changePassword,
  recoveryStatus,
  regenerateRecoveryCodes,
  updateProfile,
} from './_shared/account'
import { getProfile, requireAuth, toPublicUser } from './_shared/auth'
import {
  badRequest,
  notFound,
  ok,
  optionsResponse,
  serverError,
  unauthorized,
} from './_shared/response'
import { attachBlobsContext } from './_shared/storage'
import { accountActionSchema, parseBody, updateProfileSchema } from './_shared/validation'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  try {
    if (event.httpMethod === 'GET') {
      const profile = await getProfile(auth.userId)
      if (!profile) return notFound('User profile not found')
      const recovery = await recoveryStatus(auth.userId)
      return ok({ user: toPublicUser(profile), recovery })
    }

    if (event.httpMethod === 'PATCH') {
      const parsed = parseBody(event.body, updateProfileSchema)
      if ('error' in parsed) return badRequest(parsed.error, parsed.details)
      const profile = await updateProfile(auth.userId, parsed.data)
      return ok({ user: toPublicUser(profile) })
    }

    if (event.httpMethod === 'POST') {
      const parsed = parseBody(event.body, accountActionSchema)
      if ('error' in parsed) return badRequest(parsed.error, parsed.details)
      const action = parsed.data

      if (action.action === 'password') {
        if (action.newPassword !== action.confirmPassword) {
          return badRequest('Passwords do not match')
        }
        await changePassword(auth.userId, action.currentPassword, action.newPassword)
        return ok({ success: true })
      }

      if (action.action === 'regenerate-recovery') {
        const result = await regenerateRecoveryCodes(auth.userId, action.password)
        return ok(result)
      }

      const profile = await acknowledgeRecoveryCodes(auth.userId)
      return ok({ user: toPublicUser(profile) })
    }

    return badRequest('Method not allowed')
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('Account not found')
    if (err instanceof Error && err.message === 'BAD_PASSWORD') {
      return unauthorized('Current password is incorrect')
    }
    console.error('account', err)
    return serverError('Could not update account')
  }
}
