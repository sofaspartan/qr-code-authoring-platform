import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, ApiError, type RegisterPayload } from '@/services/api'
import type { PublicUser } from '@/types'

interface AuthContextValue {
  user: PublicUser | null
  loading: boolean
  recoveryCodes: string[] | null
  clearRecoveryCodes: () => void
  login: (email: string, password: string, remember?: boolean) => Promise<void>
  register: (payload: RegisterPayload) => Promise<string[]>
  recover: (payload: {
    email: string
    recoveryCode: string
    newPassword: string
    confirmPassword: string
  }) => Promise<string | undefined>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null)

  const refresh = useCallback(async () => {
    try {
      const { user: me } = await api.me()
      setUser(me)
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
        setUser(null)
      } else {
        setUser(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login = useCallback(async (email: string, password: string, remember?: boolean) => {
    const { user: next } = await api.login({ email, password, remember })
    setUser(next)
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const { user: next, recoveryCodes: codes } = await api.register(payload)
    setUser(next)
    setRecoveryCodes(codes)
    return codes
  }, [])

  const recover = useCallback(
    async (payload: {
      email: string
      recoveryCode: string
      newPassword: string
      confirmPassword: string
    }) => {
      const result = await api.recover(payload)
      setUser(result.user)
      return result.message
    },
    [],
  )

  const logout = useCallback(async () => {
    await api.logout()
    setUser(null)
    setRecoveryCodes(null)
  }, [])

  const clearRecoveryCodes = useCallback(() => setRecoveryCodes(null), [])

  const value = useMemo(
    () => ({
      user,
      loading,
      recoveryCodes,
      clearRecoveryCodes,
      login,
      register,
      recover,
      logout,
      refresh,
    }),
    [
      user,
      loading,
      recoveryCodes,
      clearRecoveryCodes,
      login,
      register,
      recover,
      logout,
      refresh,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
