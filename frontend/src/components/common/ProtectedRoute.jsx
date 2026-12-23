import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { ROUTES, getHomeRouteForRole } from '@/utils/constants'

/**
 * Protects routes by authentication status and optional allowed role.
 * - Unauthenticated users redirect to /login.
 * - Authenticated users hitting another role's route redirect to their own home route.
 */
export function ProtectedRoute({ allowedRole }) {
  const { isAuthenticated, role } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location.pathname }} replace />
  }

  if (allowedRole && role !== allowedRole) {
    return <Navigate to={getHomeRouteForRole(role)} replace />
  }

  return <Outlet />
}
