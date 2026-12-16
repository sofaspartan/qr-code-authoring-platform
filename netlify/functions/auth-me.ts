import type { Handler } from '@netlify/functions'
import { getProfile, requireAuth, toPublicUser } from './_shared/auth'
import { badRequest, notFound, ok, optionsResponse } from './_shared/response'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'GET') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const profile = await getProfile(auth.userId)
  if (!profile) return notFound('User profile not found')

  return ok({ user: toPublicUser(profile) })
}
