import type {
  Asset,
  ExportRecord,
  Folder,
  PublicUser,
  QRCodeRecord,
  QRDesign,
  QRStatus,
  StyleTemplate,
  UserPreferences,
} from '@/types'

const API_BASE = '/.netlify/functions'

export class ApiError extends Error {
  status: number
  details?: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  if (response.status === 204) {
    return undefined as T
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(
      (data as { error?: string }).error || 'Request failed',
      response.status,
      (data as { details?: unknown }).details,
    )
  }
  return data as T
}

export interface RegisterPayload {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  acceptTerms: true
}

export interface RegisterResponse {
  user: PublicUser
  recoveryCodes: string[]
  message: string
}

export interface AuthResponse {
  user: PublicUser
  message?: string
  remainingCodes?: number
}

export interface CreateQrPayload {
  name: string
  description?: string
  destinationUrl: string
  design?: QRDesign
  tags?: string[]
  folderId?: string
}

export interface UpdateQrPayload {
  name?: string
  description?: string | null
  destinationUrl?: string
  design?: QRDesign
  tags?: string[]
  folderId?: string | null
  status?: QRStatus
}

export interface QrAnalytics {
  totalScans: number
  uniqueScans: number
  returningScans: number
  botScans: number
  humanScans: number
  last7Days: number
  byDevice: Record<string, number>
  byBrowser: Record<string, number>
  recent: Array<{
    id: string
    timestamp: string
    deviceType?: string
    browser?: string
    isBot: boolean
    isUnique: boolean
  }>
}

export const api = {
  health: () => request<{ status: string }>('/health'),
  register: (payload: RegisterPayload) =>
    request<RegisterResponse>('/auth-register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string; remember?: boolean }) =>
    request<AuthResponse>('/auth-login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ success: boolean }>('/auth-logout', { method: 'POST' }),
  me: () => request<{ user: PublicUser }>('/auth-me'),
  recover: (payload: {
    email: string
    recoveryCode: string
    newPassword: string
    confirmPassword: string
  }) =>
    request<AuthResponse>('/auth-recover', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listQrCodes: () => request<{ items: QRCodeRecord[] }>('/qr-list'),
  getQrCode: (id: string) =>
    request<{ qr: QRCodeRecord }>(`/qr-get?id=${encodeURIComponent(id)}`),
  createQrCode: (payload: CreateQrPayload) =>
    request<{ qr: QRCodeRecord }>('/qr-create', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateQrCode: (id: string, payload: UpdateQrPayload) =>
    request<{ qr: QRCodeRecord }>(`/qr-update?id=${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteQrCode: (id: string) =>
    request<{ success: boolean }>(`/qr-delete?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  duplicateQrCode: (id: string) =>
    request<{ qr: QRCodeRecord }>(`/qr-duplicate?id=${encodeURIComponent(id)}`, {
      method: 'POST',
    }),
  getQrAnalytics: (id: string) =>
    request<{ qr: QRCodeRecord; analytics: QrAnalytics }>(
      `/analytics-qr?id=${encodeURIComponent(id)}`,
    ),
  getAccountAnalytics: () =>
    request<{ summary: { totalScans: number; uniqueScans: number; qrCount: number } }>(
      '/analytics-qr',
    ),

  listStyleTemplates: () => request<{ items: StyleTemplate[] }>('/style-template-list'),
  createStyleTemplate: (payload: { name: string; design: QRDesign }) =>
    request<{ template: StyleTemplate }>('/style-template-create', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateStyleTemplate: (
    id: string,
    payload: { name?: string; design?: QRDesign },
  ) =>
    request<{ template: StyleTemplate }>(
      `/style-template-update?id=${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    ),
  deleteStyleTemplate: (id: string) =>
    request<{ success: boolean }>(`/style-template-delete?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getAccount: () =>
    request<{
      user: PublicUser
      recovery: { remaining: number; acknowledged: boolean }
    }>('/account'),
  updateProfile: (payload: {
    firstName?: string
    lastName?: string
    preferences?: UserPreferences
  }) =>
    request<{ user: PublicUser }>('/account', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: {
    currentPassword: string
    newPassword: string
    confirmPassword: string
  }) =>
    request<{ success: boolean }>('/account', {
      method: 'POST',
      body: JSON.stringify({ action: 'password', ...payload }),
    }),
  regenerateRecoveryCodes: (password: string) =>
    request<{ recoveryCodes: string[]; user: PublicUser }>('/account', {
      method: 'POST',
      body: JSON.stringify({ action: 'regenerate-recovery', password }),
    }),
  acknowledgeRecoveryCodes: () =>
    request<{ user: PublicUser }>('/account', {
      method: 'POST',
      body: JSON.stringify({ action: 'acknowledge-recovery' }),
    }),

  listFolders: () => request<{ items: Folder[] }>('/folders'),
  createFolder: (payload: { name: string; description?: string; color?: string }) =>
    request<{ folder: Folder }>('/folders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateFolder: (
    id: string,
    payload: { name?: string; description?: string; color?: string },
  ) =>
    request<{ folder: Folder }>(`/folders?id=${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteFolder: (id: string) =>
    request<void>(`/folders?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),

  listAssets: () => request<{ items: Asset[] }>('/assets'),
  createAsset: (payload: { name: string; dataUrl: string }) =>
    request<{ asset: Asset }>('/assets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAsset: (id: string) =>
    request<void>(`/assets?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),

  listExports: () => request<{ items: ExportRecord[] }>('/exports'),
  recordExport: (payload: { qrCodeId: string; format: string; fileName: string }) =>
    request<{ export: ExportRecord }>('/exports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}
