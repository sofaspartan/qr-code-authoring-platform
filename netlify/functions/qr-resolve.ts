import type { Handler } from '@netlify/functions'
import { resolveByShortCode } from './_shared/qr'
import {
import { attachBlobsContext } from './_shared/storage'
  newVisitorId,
  recordScan,
  visitorHashFromEvent,
} from './_shared/scans'

function htmlPage(title: string, body: string) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:IBM Plex Sans,system-ui,sans-serif;background:#f4f6f9;color:#0f172a}
    .card{max-width:28rem;padding:2rem;border:1px solid #e2e8f0;border-radius:1rem;background:#fff;text-align:center;box-shadow:0 1px 2px rgb(15 23 42 / 6%)}
    h1{font-size:1.25rem;margin:0 0 .5rem}
    p{margin:0;color:#475569;line-height:1.5}
    .brand{display:inline-flex;align-items:center;gap:.5rem;margin-bottom:1rem;color:#2563eb;font-weight:600}
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">Qraft</div>
    <h1>${title}</h1>
    <p>${body}</p>
  </div>
</body>
</html>`
}

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' }
  }

  const fromQuery = event.queryStringParameters?.code
  const pathParts = (event.path || '').split('/').filter(Boolean)
  const fromPath = pathParts[pathParts.length - 1]
  const code = (fromQuery || fromPath || '').replace(/[^a-zA-Z0-9]/g, '')

  if (!code) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
      body: htmlPage('Invalid link', 'This QR destination link is incomplete.'),
    }
  }

  const resolved = await resolveByShortCode(code)
  if (!resolved) {
    return {
      statusCode: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
      body: htmlPage('Not found', 'This QR code does not exist or has been removed.'),
    }
  }

  const { record, userId } = resolved
  if (record.status !== 'active') {
    return {
      statusCode: 410,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
      body: htmlPage(
        'Temporarily unavailable',
        'This QR code is paused or archived. Please try again later.',
      ),
    }
  }

  const cookieHeader = event.headers.cookie || event.headers.Cookie || ''
  const hasVid = /(?:^|;\s*)qraft_vid=/.test(cookieHeader)
  const visitorHash = hasVid
    ? visitorHashFromEvent(event)
    : newVisitorId()

  const ua = event.headers['user-agent'] || event.headers['User-Agent']
  const country =
    event.headers['x-country'] ||
    event.headers['x-nf-country-code'] ||
    event.headers['cf-ipcountry']

  try {
    await recordScan({
      qrCodeId: record.id,
      userId,
      visitorHash,
      userAgent: ua,
      country: typeof country === 'string' ? country : undefined,
    })
  } catch (err) {
    console.error('qr-resolve scan', err)
  }

  const destinationUrl = String(record.destination.url || '')
  if (!/^https?:\/\//i.test(destinationUrl)) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
      body: htmlPage('Unsafe destination', 'This QR code points to an unsupported destination.'),
    }
  }

  const headers: Record<string, string> = {
    Location: destinationUrl,
    'Cache-Control': 'no-store',
  }
  if (!hasVid) {
    headers['Set-Cookie'] =
      `qraft_vid=${visitorHash}; Path=/; Max-Age=31536000; SameSite=Lax`
  }

  return {
    statusCode: 302,
    headers,
    body: '',
  }
}
