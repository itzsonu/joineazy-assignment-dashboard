import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/common'
import {
  AssignmentProvider,
  AuthProvider,
  CourseProvider,
  GroupProvider,
  NotificationProvider,
  ThemeProvider,
  ToastProvider,
} from '@/context'
import { useAuth } from '@/hooks/useAuth'
import { AdminLayout, StudentLayout } from '@/layouts'
import {
  AdminAssignmentMonitoringPage,
  AdminAssignmentsPage,
  AdminCourseAssignmentsPage,
  AdminDashboardPage,
  AdminGroupsPage,
  AdminStudentsPage,
} from '@/pages/admin'
import { LoginPage, RegisterPage } from '@/pages/auth'
import {
  StudentArchivePage,
  StudentAssignmentDetailPage,
  StudentAssignmentsPage,
  StudentCourseAssignmentsPage,
  StudentGroupsPage,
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

      {/* Public Authentication Routes */}
      <Route element={<PublicOnlyRoute />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
      </Route>

      {/* Protected Student Portal */}
      <Route element={<ProtectedRoute allowedRole={ROLES.STUDENT} />}>
        <Route element={<StudentLayout />}>
          <Route path={ROUTES.STUDENT_HOME} element={<StudentOverviewPage />} />
          <Route
            path={ROUTES.STUDENT_COURSE_ASSIGNMENTS}
            element={<StudentCourseAssignmentsPage />}
          />
          <Route
            path={ROUTES.STUDENT_ASSIGNMENTS}
            element={<StudentAssignmentsPage />}
          />
          <Route
            path={ROUTES.STUDENT_GROUPS}
            element={<StudentGroupsPage />}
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

      {/* Protected Admin (Faculty) Console */}
      <Route element={<ProtectedRoute allowedRole={ROLES.ADMIN} />}>
        <Route element={<AdminLayout />}>
          <Route path={ROUTES.ADMIN_HOME} element={<AdminDashboardPage />} />
          <Route
            path={ROUTES.ADMIN_COURSE_ASSIGNMENTS}
            element={<AdminCourseAssignmentsPage />}
          />
          <Route
            path={ROUTES.ADMIN_ASSIGNMENTS}
            element={<AdminAssignmentsPage />}
          />
          <Route path={ROUTES.ADMIN_GROUPS} element={<AdminGroupsPage />} />
          <Route
            path={ROUTES.ADMIN_MONITORING}
            element={<AdminAssignmentMonitoringPage />}
          />
          <Route path={ROUTES.ADMIN_STUDENTS} element={<AdminStudentsPage />} />
          <Route
            path="/admin/*"
            element={<Navigate to={ROUTES.ADMIN_HOME} replace />}
          />
        </Route>
      </Route>

      {/* Fallback Route */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AssignmentProvider>
            <CourseProvider>
              <GroupProvider>
                <NotificationProvider>
                  <ToastProvider>
                    <AppRoutes />
                  </ToastProvider>
                </NotificationProvider>
              </GroupProvider>
            </CourseProvider>
          </AssignmentProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
