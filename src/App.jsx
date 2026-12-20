import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/common'
import { AssignmentProvider, AuthProvider, ToastProvider } from '@/context'
import { useAuth } from '@/hooks/useAuth'
import { StudentLayout } from '@/layouts'
import { AdminPlaceholderPage } from '@/pages/admin'
import { LoginPage } from '@/pages/auth'
import {
  StudentArchivePage,
  StudentAssignmentDetailPage,
  StudentAssignmentsPage,
  StudentOverviewPage,
} from '@/pages/student'
import { ROLES, ROUTES, getHomeRouteForRole } from '@/utils/constants'

function RootRedirect() {
  const { isAuthenticated, role } = useAuth()
  return (
    <Navigate
      to={isAuthenticated ? getHomeRouteForRole(role) : ROUTES.LOGIN}
      replace
    />
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Public Authentication Route */}
      <Route element={<PublicOnlyRoute />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
      </Route>

      {/* Protected Student Portal */}
      <Route element={<ProtectedRoute allowedRole={ROLES.STUDENT} />}>
        <Route element={<StudentLayout />}>
          <Route path={ROUTES.STUDENT_HOME} element={<StudentOverviewPage />} />
          <Route
            path={ROUTES.STUDENT_ASSIGNMENTS}
            element={<StudentAssignmentsPage />}
          />
          <Route
            path={ROUTES.STUDENT_DETAIL}
            element={<StudentAssignmentDetailPage />}
          />
          <Route
            path={ROUTES.STUDENT_ARCHIVE}
            element={<StudentArchivePage />}
          />
          <Route
            path="/student/*"
            element={<Navigate to={ROUTES.STUDENT_HOME} replace />}
          />
        </Route>
      </Route>

      {/* Protected Admin (Faculty) Routes — Phase 5 placeholder */}
      <Route element={<ProtectedRoute allowedRole={ROLES.ADMIN} />}>
        <Route path={ROUTES.ADMIN_HOME} element={<AdminPlaceholderPage />} />
        <Route
          path="/admin/*"
          element={<Navigate to={ROUTES.ADMIN_HOME} replace />}
        />
      </Route>

      {/* Fallback Route */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AssignmentProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </AssignmentProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
