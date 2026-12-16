import type { Handler } from '@netlify/functions'
import { ok, optionsResponse } from './_shared/response'

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse()
  return ok({ status: 'ok', service: 'qraft', phase: 1 })
}
