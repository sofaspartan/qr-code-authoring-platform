export function publicQrPath(shortCode: string): string {
  return `/q/${shortCode}`
}

export function publicQrUrl(shortCode: string, origin = window.location.origin): string {
  return `${origin}${publicQrPath(shortCode)}`
}
