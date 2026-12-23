export {
  authenticateMockUser,
  clearStoredSession,
  createSimulatedToken,
  findUserById,
  getAllUsers,
  getUsersByRole,
  loadRegisteredUsers,
  loadStoredSession,
  loadStoredSessionRecord,
  registerMockUser,
  saveStoredSession,
  validateSimulatedToken,
} from './authService.js'
export { loadAssignmentsList, saveAssignmentsList } from './assignmentService.js'
export {
  loadCoursesList,
  makeCourseId,
  migrateCoursesFromAssignments,
  normalizeCourse,
  normalizeCourseCode,
  saveCoursesList,
  validateCourseForm,
} from './courseService.js'
export {
  createGroupRecord,
  getGroupsForCourse,
  getStudentGroupInCourse,
  joinGroupRecord,
  loadGroupsList,
  makeGroupId,
  normalizeGroup,
  saveGroupsList,
} from './groupService.js'
export { loadNotifications, saveNotifications } from './notificationService.js'
export { loadSubmissionsMap, saveSubmissionsMap } from './submissionService.js'
