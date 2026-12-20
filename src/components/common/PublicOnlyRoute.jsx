import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getHomeRouteForRole } from '@/utils/constants'

/**
 * Prevents already-authenticated users from seeing the login screen,
 * redirecting them straight to their permitted role home route.
 */
export function PublicOnlyRoute() {
  const { isAuthenticated, role } = useAuth()

  if (isAuthenticated) {
    return <Navigate to={getHomeRouteForRole(role)} replace />
  }

  return <Outlet />
}
