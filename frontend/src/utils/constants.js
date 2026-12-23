/**
 * Canonical design & domain constants aligned with joineazy_ui_ux_design_spec.md (v2.0).
 */

export const ROLES = Object.freeze({
  STUDENT: 'student',
  ADMIN: 'admin',
})

export const ROLE_LABELS = Object.freeze({
  [ROLES.STUDENT]: 'Student',
  [ROLES.ADMIN]: 'Professor',
})

/**
 * Maps user-facing role labels ("professor") to the canonical internal role ("admin").
 */
export function normalizeRole(role) {
  const value = typeof role === 'string' ? role.trim().toLowerCase() : ''
  if (value === ROLES.STUDENT) return ROLES.STUDENT
  if (value === ROLES.ADMIN || value === 'professor') return ROLES.ADMIN
  return null
}

export const SUBMISSION_TYPES = Object.freeze({
  INDIVIDUAL: 'individual',
  GROUP: 'group',
})

export const ASSIGNMENT_TARGETS = Object.freeze({
  ALL: 'all',
  SELECTED: 'selected',
})

export const ROUTES = Object.freeze({
  LOGIN: '/login',
  REGISTER: '/register',
  STUDENT_HOME: '/student/overview',
  STUDENT_COURSE_ASSIGNMENTS: '/student/courses/:courseId/assignments',
  STUDENT_ASSIGNMENTS: '/student/assignments',
  STUDENT_GROUPS: '/student/groups',
  STUDENT_ARCHIVE: '/student/archive',
  STUDENT_DETAIL: '/student/assignments/:assignmentId',
  ADMIN_HOME: '/admin/dashboard',
  ADMIN_COURSE_ASSIGNMENTS: '/admin/courses/:courseId/assignments',
  ADMIN_ASSIGNMENTS: '/admin/assignments',
  ADMIN_GROUPS: '/admin/groups',
  ADMIN_MONITORING: '/admin/assignments/:assignmentId',
  ADMIN_STUDENTS: '/admin/students',
})

export const STORAGE_KEYS = Object.freeze({
  USERS: 'joineazy_users_v1',
  AUTH_SESSION: 'joineazy_auth_session_v1',
  COURSES: 'joineazy_courses_v1',
  GROUPS: 'joineazy_groups_v1',
  ASSIGNMENTS: 'joineazy_assignments_v1',
  SUBMISSIONS: 'joineazy_submissions_v1',
  NOTIFICATIONS: 'joineazy_notifications_v1',
  THEME: 'joineazy_theme_v1',
  SEED_VERSION: 'joineazy_seed_version_v1',
})

export const THEMES = Object.freeze({
  LIGHT: 'light',
  DARK: 'dark',
})

export const ASSIGNMENT_STATUS = Object.freeze({
  SUBMITTED: 'Submitted',
  PENDING: 'Pending',
  OVERDUE: 'Overdue',
})

export const SORT_OPTIONS = Object.freeze({
  DUE_ASC: 'due-asc',
  DUE_DESC: 'due-desc',
  CODE_ASC: 'code-asc',
})

export const STUDENT_NAV_ITEMS = Object.freeze([
  { label: 'Overview', path: '/student/overview' },
  { label: 'Assignments', path: '/student/assignments' },
  { label: 'Groups', path: '/student/groups' },
  { label: 'Archive', path: '/student/archive' },
])

export const ADMIN_NAV_ITEMS = Object.freeze([
  { label: 'Dashboard', path: '/admin/dashboard' },
  { label: 'Assignments', path: '/admin/assignments' },
  { label: 'Groups', path: '/admin/groups' },
  { label: 'Students', path: '/admin/students' },
])

export function getHomeRouteForRole(role) {
  return role === ROLES.ADMIN ? ROUTES.ADMIN_HOME : ROUTES.STUDENT_HOME
}

export function getStudentDetailRoute(assignmentId) {
  return `/student/assignments/${assignmentId}`
}

export function getStudentCourseAssignmentsRoute(courseId) {
  return `/student/courses/${courseId}/assignments`
}

export function getAdminMonitoringRoute(assignmentId) {
  return `/admin/assignments/${assignmentId}`
}

export function getAdminCourseAssignmentsRoute(courseId) {
  return `/admin/courses/${courseId}/assignments`
}
