import type { Handler } from '@netlify/functions'
import { requireAuth } from './_shared/auth'
import { getUserQrCode } from './_shared/qr'
import { getAccountAnalytics, getQrAnalytics } from './_shared/scans'
import { badRequest, notFound, ok, optionsResponse, serverError } from './_shared/response'
import { attachBlobsContext } from './_shared/storage'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  if (event.httpMethod !== 'GET') return badRequest('Method not allowed')

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id

  try {
    if (!id) {
      const summary = await getAccountAnalytics(auth.userId)
      return ok({ summary })
    }

    const qr = await getUserQrCode(auth.userId, id)
    if (!qr) return notFound('QR code not found')
    const analytics = await getQrAnalytics(id, auth.userId)
    return ok({ qr, analytics })
  } catch (err) {
    console.error('analytics-qr', err)
    return serverError('Could not load analytics')
  }
}
