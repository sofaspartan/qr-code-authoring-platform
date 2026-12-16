import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import type { HandlerEvent } from '@netlify/functions'
import type { PublicUser, UserAuthRecord, UserProfile } from '../../../src/types'
import { DEFAULT_PREFERENCES, SCHEMA_VERSION } from '../../../src/types'
import { getStorage } from './storage'
import { BLOB_STORES, keys } from './stores'

const COOKIE_NAME = 'qraft_session'
const TOKEN_TTL = '7d'
const BCRYPT_ROUNDS = 10
const RECOVERY_CODE_COUNT = 10

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  const fallback = 'dev-only-jwt-secret-change-in-production-32+'
  if (process.env.NODE_ENV === 'production' && (!secret || secret.length < 32)) {
    throw new Error('JWT_SECRET must be set to a 32+ character value in production')
  }
  return new TextEncoder().encode(secret && secret.length >= 32 ? secret : fallback)
}

export function toPublicUser(profile: UserProfile): PublicUser {
  return {
    id: profile.id,
    email: profile.email,
    firstName: profile.firstName,
    lastName: profile.lastName,
    profileImage: profile.profileImage,
    preferences: profile.preferences,
    createdAt: profile.createdAt,
    recoveryCodesAcknowledged: profile.recoveryCodesAcknowledged === true,
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function generateRecoveryCodes(): string[] {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const codes: string[] = []
  for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
    const bytes = crypto.getRandomValues(new Uint8Array(8))
    let code = ''
    for (let j = 0; j < 8; j++) {
      code += alphabet[bytes[j]! % alphabet.length]
      if (j === 3) code += '-'
    }
    codes.push(code)
  }
  return codes
}

export async function hashRecoveryCodes(codes: string[]): Promise<string[]> {
  return Promise.all(codes.map((c) => bcrypt.hash(normalizeRecoveryCode(c), BCRYPT_ROUNDS)))
}

export function normalizeRecoveryCode(code: string): string {
  return code.replace(/[\s-]/g, '').toUpperCase()
}

export async function createSessionToken(userId: string, email: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(TOKEN_TTL)
    .sign(getJwtSecret())
}

export async function verifySessionToken(
  token: string,
): Promise<{ userId: string; email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret())
    if (!payload.sub || typeof payload.email !== 'string') return null
    return { userId: payload.sub, email: payload.email }
  } catch {
    return null
  }
}

export function sessionCookie(token: string): string {
  const maxAge = 60 * 60 * 24 * 7
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export function clearSessionCookie(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`
}

export function extractToken(event: HandlerEvent): string | null {
  const auth = event.headers.authorization || event.headers.Authorization
  if (auth?.startsWith('Bearer ')) {
    return auth.slice(7).trim()
  }

  const cookieHeader = event.headers.cookie || event.headers.Cookie
  if (!cookieHeader) return null
  const parts = cookieHeader.split(';').map((p) => p.trim())
  for (const part of parts) {
    if (part.startsWith(`${COOKIE_NAME}=`)) {
      return part.slice(COOKIE_NAME.length + 1)
    }
  }
  return null
}

export async function requireAuth(
  event: HandlerEvent,
): Promise<{ userId: string; email: string } | { error: ReturnType<typeof import('./response').unauthorized> }> {
  const { unauthorized } = await import('./response')
  const token = extractToken(event)
  if (!token) return { error: unauthorized('Missing session') }
  const session = await verifySessionToken(token)
  if (!session) return { error: unauthorized('Invalid or expired session') }
  return session
}

export async function findUserIdByEmail(email: string): Promise<string | null> {
  const storage = getStorage()
  const record = await storage.getJSON<{ userId: string }>(
    BLOB_STORES.qrIndexes,
    keys.emailIndex(email),
  )
  return record?.userId ?? null
}

export async function getProfile(userId: string): Promise<UserProfile | null> {
  return getStorage().getJSON<UserProfile>(BLOB_STORES.userProfiles, keys.profile(userId))
}

export async function getAuthRecord(userId: string): Promise<UserAuthRecord | null> {
  return getStorage().getJSON<UserAuthRecord>(BLOB_STORES.userProfiles, keys.auth(userId))
}

export async function createUserAccount(input: {
  firstName: string
  lastName: string
  email: string
  password: string
}): Promise<{ profile: UserProfile; recoveryCodes: string[]; token: string }> {
  const storage = getStorage()
  const email = input.email.trim().toLowerCase()
  const existing = await findUserIdByEmail(email)
  if (existing) {
    throw new Error('EMAIL_TAKEN')
  }

  const userId = crypto.randomUUID()
  const now = new Date().toISOString()
  const recoveryCodes = generateRecoveryCodes()
  const [passwordHash, recoveryCodeHashes] = await Promise.all([
    hashPassword(input.password),
    hashRecoveryCodes(recoveryCodes),
  ])

  const profile: UserProfile = {
    id: userId,
    email,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    createdAt: now,
    updatedAt: now,
    preferences: {
      ...DEFAULT_PREFERENCES,
      timezone: 'UTC',
    },
    recoveryCodesAcknowledged: false,
    schemaVersion: SCHEMA_VERSION,
  }

  const authRecord: UserAuthRecord = {
    userId,
    email,
    passwordHash,
    recoveryCodeHashes,
    createdAt: now,
    updatedAt: now,
    schemaVersion: SCHEMA_VERSION,
  }

  await storage.setJSON(BLOB_STORES.userProfiles, keys.profile(userId), profile)
  await storage.setJSON(BLOB_STORES.userProfiles, keys.auth(userId), authRecord)
  await storage.setJSON(BLOB_STORES.qrIndexes, keys.emailIndex(email), { userId, email })

  // Default folders for new accounts
  const defaultFolders = [
    { name: 'Marketing', color: '#2563eb' },
    { name: 'Events', color: '#059669' },
  ]
  for (const folder of defaultFolders) {
    const folderId = crypto.randomUUID()
    await storage.setJSON(BLOB_STORES.qrFolders, keys.folder(userId, folderId), {
      id: folderId,
      userId,
      name: folder.name,
      color: folder.color,
      createdAt: now,
      updatedAt: now,
      schemaVersion: SCHEMA_VERSION,
    })
  }

  const token = await createSessionToken(userId, email)
  return { profile, recoveryCodes, token }
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<{ profile: UserProfile; token: string } | null> {
  const userId = await findUserIdByEmail(email.trim().toLowerCase())
  if (!userId) return null
  const auth = await getAuthRecord(userId)
  const profile = await getProfile(userId)
  if (!auth || !profile) return null
  const valid = await verifyPassword(password, auth.passwordHash)
  if (!valid) return null
  const token = await createSessionToken(userId, profile.email)
  return { profile, token }
}

export async function recoverWithCode(input: {
  email: string
  recoveryCode: string
  newPassword: string
}): Promise<{ profile: UserProfile; token: string; remainingCodes: number } | null> {
  const storage = getStorage()
  const email = input.email.trim().toLowerCase()
  const userId = await findUserIdByEmail(email)
  if (!userId) return null

  const auth = await getAuthRecord(userId)
  const profile = await getProfile(userId)
  if (!auth || !profile) return null

  const normalized = normalizeRecoveryCode(input.recoveryCode)
  let matchIndex = -1
  for (let i = 0; i < auth.recoveryCodeHashes.length; i++) {
    const ok = await bcrypt.compare(normalized, auth.recoveryCodeHashes[i]!)
    if (ok) {
      matchIndex = i
      break
    }
  }
  if (matchIndex < 0) return null

  const remainingHashes = auth.recoveryCodeHashes.filter((_, i) => i !== matchIndex)
  const now = new Date().toISOString()
  const updatedAuth: UserAuthRecord = {
    ...auth,
    passwordHash: await hashPassword(input.newPassword),
    recoveryCodeHashes: remainingHashes,
    updatedAt: now,
  }
  await storage.setJSON(BLOB_STORES.userProfiles, keys.auth(userId), updatedAuth)

  const token = await createSessionToken(userId, email)
  return { profile, token, remainingCodes: remainingHashes.length }
}
