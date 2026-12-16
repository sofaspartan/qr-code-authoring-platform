const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Credentials': 'true',
}

export function json(
  statusCode: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  }
}

export function ok(body: unknown, extraHeaders?: Record<string, string>) {
  return json(200, body, extraHeaders)
}

export function created(body: unknown, extraHeaders?: Record<string, string>) {
  return json(201, body, extraHeaders)
}

export function badRequest(message: string, details?: unknown) {
  return json(400, { error: message, details })
}

export function unauthorized(message = 'Unauthorized') {
  return json(401, { error: message })
}

export function forbidden(message = 'Forbidden') {
  return json(403, { error: message })
}

export function notFound(message = 'Not found') {
  return json(404, { error: message })
}

export function conflict(message: string) {
  return json(409, { error: message })
}

export function serverError(message = 'Internal server error') {
  return json(500, { error: message })
}

export function noContent(extraHeaders?: Record<string, string>) {
  return {
    statusCode: 204,
    headers: { ...CORS_HEADERS, ...extraHeaders },
    body: '',
  }
}

export function optionsResponse() {
  return {
    statusCode: 204,
    headers: CORS_HEADERS,
    body: '',
  }
}
