import type { UserPreferences, UserProfile } from '../../../src/types'
import {
  generateRecoveryCodes,
  getAuthRecord,
  getProfile,
  hashPassword,
  hashRecoveryCodes,
  toPublicUser,
  verifyPassword,
} from './auth'
import { getStorage } from './storage'
import { BLOB_STORES, keys } from './stores'

export async function updateProfile(
  userId: string,
  patch: {
    firstName?: string
    lastName?: string
    preferences?: UserPreferences
  },
): Promise<UserProfile> {
  const storage = getStorage()
  const profile = await getProfile(userId)
  if (!profile) throw new Error('NOT_FOUND')

  const next: UserProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  }
  if (patch.firstName !== undefined) next.firstName = patch.firstName.trim()
  if (patch.lastName !== undefined) next.lastName = patch.lastName.trim()
  if (patch.preferences) next.preferences = patch.preferences

  await storage.setJSON(BLOB_STORES.userProfiles, keys.profile(userId), next)
  return next
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const storage = getStorage()
  const auth = await getAuthRecord(userId)
  if (!auth) throw new Error('NOT_FOUND')
  const valid = await verifyPassword(currentPassword, auth.passwordHash)
  if (!valid) throw new Error('BAD_PASSWORD')
  auth.passwordHash = await hashPassword(newPassword)
  auth.updatedAt = new Date().toISOString()
  await storage.setJSON(BLOB_STORES.userProfiles, keys.auth(userId), auth)
}

export async function recoveryStatus(userId: string): Promise<{
  remaining: number
  acknowledged: boolean
}> {
  const [auth, profile] = await Promise.all([getAuthRecord(userId), getProfile(userId)])
  if (!auth || !profile) throw new Error('NOT_FOUND')
  return {
    remaining: auth.recoveryCodeHashes.length,
    acknowledged: profile.recoveryCodesAcknowledged === true,
  }
}

export async function regenerateRecoveryCodes(
  userId: string,
  password: string,
): Promise<{ recoveryCodes: string[]; user: ReturnType<typeof toPublicUser> }> {
  const storage = getStorage()
  const auth = await getAuthRecord(userId)
  const profile = await getProfile(userId)
  if (!auth || !profile) throw new Error('NOT_FOUND')
  const valid = await verifyPassword(password, auth.passwordHash)
  if (!valid) throw new Error('BAD_PASSWORD')

  const recoveryCodes = generateRecoveryCodes()
  const now = new Date().toISOString()
  auth.recoveryCodeHashes = await hashRecoveryCodes(recoveryCodes)
  auth.updatedAt = now
  profile.recoveryCodesAcknowledged = false
  profile.updatedAt = now

  await storage.setJSON(BLOB_STORES.userProfiles, keys.auth(userId), auth)
  await storage.setJSON(BLOB_STORES.userProfiles, keys.profile(userId), profile)
  return { recoveryCodes, user: toPublicUser(profile) }
}

export async function acknowledgeRecoveryCodes(userId: string): Promise<UserProfile> {
  const storage = getStorage()
  const profile = await getProfile(userId)
  if (!profile) throw new Error('NOT_FOUND')
  profile.recoveryCodesAcknowledged = true
  profile.updatedAt = new Date().toISOString()
  await storage.setJSON(BLOB_STORES.userProfiles, keys.profile(userId), profile)
  return profile
}
