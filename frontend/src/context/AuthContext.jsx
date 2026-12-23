import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  authenticateMockUser,
  clearStoredSession,
  loadStoredSessionRecord,
  registerMockUser,
  saveStoredSession,
} from '@/services/authService'
import { STORAGE_KEYS } from '@/utils/constants'
import { AuthContext } from './authContextValue.js'

export function AuthProvider({ children }) {
  const [sessionState, setSessionState] = useState(() => loadStoredSessionRecord())
  const [isLoading, setIsLoading] = useState(false)
  const [authError, setAuthError] = useState(null)

  const currentUser = sessionState?.user ?? null
  const sessionToken = sessionState?.token ?? null

  // Keep open browser tabs synchronized when signing in/out, switching accounts,
  // or registering a new user.
  useEffect(() => {
    function handleStorage(event) {
      if (
        event.key === STORAGE_KEYS.AUTH_SESSION ||
        event.key === STORAGE_KEYS.USERS
      ) {
        setSessionState(loadStoredSessionRecord())
        setAuthError(null)
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const clearAuthError = useCallback(() => {
    setAuthError(null)
  }, [])

  const login = useCallback(async ({ email, password, role, rememberMe = true }) => {
    setIsLoading(true)
    setAuthError(null)

    try {
      const result = await authenticateMockUser({ email, password, role })

      if (!result.ok) {
        setAuthError({ field: result.field, message: result.error })
        return { ok: false, error: result.error, field: result.field }
      }

      clearStoredSession()
      const token = saveStoredSession(result.user, rememberMe)
      setSessionState({ user: result.user, token })
      return { ok: true, user: result.user, token }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const register = useCallback(
    async ({ name, email, password, confirmPassword, role, rememberMe = true }) => {
      setIsLoading(true)
      setAuthError(null)

      try {
        const result = await registerMockUser({
          name,
          email,
          password,
          confirmPassword,
          role,
        })

        if (!result.ok) {
          setAuthError({ field: result.field, message: result.error })
          return { ok: false, error: result.error, field: result.field }
        }

        clearStoredSession()
        const token = saveStoredSession(result.user, rememberMe)
        setSessionState({ user: result.user, token })
        return { ok: true, user: result.user, token }
      } finally {
        setIsLoading(false)
      }
    },
    [],
  )

  const logout = useCallback(() => {
    clearStoredSession()
    setSessionState(null)
    setAuthError(null)
    setIsLoading(false)
  }, [])

  const value = useMemo(
    () => ({
      currentUser,
      sessionToken,
      role: currentUser?.role ?? null,
      isAuthenticated: Boolean(currentUser),
      isLoading,
      authError,
      login,
      register,
      logout,
      clearAuthError,
    }),
    [
      currentUser,
      sessionToken,
      isLoading,
      authError,
      login,
      register,
      logout,
      clearAuthError,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
