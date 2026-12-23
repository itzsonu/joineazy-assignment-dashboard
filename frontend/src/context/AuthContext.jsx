import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  authenticateMockUser,
  clearStoredSession,
  loadStoredSession,
  saveStoredSession,
} from '@/services/authService'
import { STORAGE_KEYS } from '@/utils/constants'
import { AuthContext } from './authContextValue.js'

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => loadStoredSession())
  const [isLoading, setIsLoading] = useState(false)
  const [authError, setAuthError] = useState(null)

  // Keep open browser tabs in sync when signing in/out or switching accounts.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === STORAGE_KEYS.AUTH_SESSION) {
        setCurrentUser(loadStoredSession())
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

      // Clear both stores before writing to localStorage (remembered) or sessionStorage.
      clearStoredSession()
      saveStoredSession(result.user, rememberMe)
      setCurrentUser(result.user)
      return { ok: true, user: result.user }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    clearStoredSession()
    setCurrentUser(null)
    setAuthError(null)
    setIsLoading(false)
  }, [])

  const value = useMemo(
    () => ({
      currentUser,
      role: currentUser?.role ?? null,
      isAuthenticated: Boolean(currentUser),
      isLoading,
      authError,
      login,
      logout,
      clearAuthError,
    }),
    [currentUser, isLoading, authError, login, logout, clearAuthError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
