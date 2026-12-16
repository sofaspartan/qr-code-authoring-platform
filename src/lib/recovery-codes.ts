const STORAGE_KEY = 'qraft.recoveryCodes'

export function stashRecoveryCodes(codes: string[]) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(codes))
}

export function readStashedRecoveryCodes(): string[] | null {
  if (typeof sessionStorage === 'undefined') return null
  const raw = sessionStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed) || parsed.some((code) => typeof code !== 'string')) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
    return parsed
  } catch {
    sessionStorage.removeItem(STORAGE_KEY)
    return null
  }
}

export function clearStashedRecoveryCodes() {
  sessionStorage.removeItem(STORAGE_KEY)
}
