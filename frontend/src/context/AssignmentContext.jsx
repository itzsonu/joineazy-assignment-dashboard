import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { getAllUsers } from '@/services/authService'
import {
  loadAssignmentsList,
  saveAssignmentsList,
} from '@/services/assignmentService'
import {
  loadSubmissionsMap,
  saveSubmissionsMap,
} from '@/services/submissionService'
import { ASSIGNMENT_TARGETS, ROLES, STORAGE_KEYS } from '@/utils/constants'
import {
  generateAssignmentId,
  resolveAdminAssignments,
} from '@/utils/adminUtils'
import {
  acknowledgeGroupSubmissionRecord,
  generateSubmissionId,
  makeGroupSubmissionKey,
  makeSubmissionKey,
  resolveStudentAssignments,
} from '@/utils/assignmentUtils'
import { AssignmentContext } from './assignmentContextValue.js'

function buildUsersById(users) {
  return users.reduce((acc, user) => {
    acc[user.id] = user
    return acc
  }, {})
}

export function AssignmentProvider({ children }) {
  const { currentUser } = useAuth()
  const [allUsers, setAllUsers] = useState(() => getAllUsers())
  const [assignments, setAssignments] = useState(() => loadAssignmentsList())
  const [submissionsByKey, setSubmissionsByKey] = useState(() => loadSubmissionsMap())

  // Refresh dynamic user registry whenever auth changes in this tab (e.g. signup).
  useEffect(() => {
    setAllUsers(getAllUsers())
  }, [currentUser?.id])

  // Keep open browser tabs synchronized across users, assignments & submissions.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === STORAGE_KEYS.USERS) {
        setAllUsers(getAllUsers())
      }
      if (event.key === STORAGE_KEYS.ASSIGNMENTS) {
        setAssignments(loadAssignmentsList())
      }
      if (event.key === STORAGE_KEYS.SUBMISSIONS) {
        setSubmissionsByKey(loadSubmissionsMap())
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const usersById = useMemo(() => buildUsersById(allUsers), [allUsers])
  const students = useMemo(
    () => allUsers.filter((user) => user.role === ROLES.STUDENT),
    [allUsers],
  )

  const attachCourseIds = useCallback((migratedAssignments) => {
    saveAssignmentsList(migratedAssignments)
    setAssignments(migratedAssignments)
  }, [])

  // Keep existing course assignments synced when a student is enrolled/unenrolled
  // (never modifies submission records):
  // - assignmentTarget === 'all': mirrors full current course enrolment.
  // - assignmentTarget === 'selected' (or unspecified legacy): intersects with
  //   enrolment so newly enrolled students are NEVER added, and removed students
  //   are always excluded.
  const syncCourseEnrollment = useCallback((courseId, enrolledStudentIds) => {
    if (!courseId || !Array.isArray(enrolledStudentIds)) return
    const uniqueEnrolled = [...new Set(enrolledStudentIds)]
    const enrolledSet = new Set(uniqueEnrolled)
    setAssignments((prev) => {
      let changed = false
      const next = prev.map((assignment) => {
        if (assignment.courseId !== courseId) return assignment
        const prevIds = [...new Set(assignment.assignedStudentIds ?? [])]
        const nextIds =
          assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
            ? uniqueEnrolled
            : prevIds.filter((id) => enrolledSet.has(id))
        if (
          prevIds.length === nextIds.length &&
          prevIds.every((id) => nextIds.includes(id))
        ) {
          return assignment
        }
        changed = true
        return { ...assignment, assignedStudentIds: nextIds }
      })
      if (changed) saveAssignmentsList(next)
      return changed ? next : prev
    })
  }, [])

  // --- Student selectors (course-enrolment aware; groups optional) ---
  const getAssignmentsForStudent = useCallback(
    (studentId, groups = [], courses = []) =>
      resolveStudentAssignments(
        assignments,
        submissionsByKey,
        studentId,
        usersById,
        Date.now(),
        groups,
        courses,
      ),
    [assignments, submissionsByKey, usersById],
  )

  const getAssignmentByIdForStudent = useCallback(
    (assignmentId, studentId, groups = [], courses = []) => {
      const list = resolveStudentAssignments(
        assignments,
        submissionsByKey,
        studentId,
        usersById,
        Date.now(),
        groups,
        courses,
      )
      return list.find((item) => item.id === assignmentId) ?? null
    },
    [assignments, submissionsByKey, usersById],
  )

  // --- Admin selectors (strictly scoped to creator instructorId) ---
  const getAssignmentsForAdmin = useCallback(
    (adminId, groups = [], courses = []) =>
      resolveAdminAssignments(
        assignments,
        submissionsByKey,
        adminId,
        usersById,
        Date.now(),
        groups,
        courses,
      ),
    [assignments, submissionsByKey, usersById],
  )

  const getAssignmentByIdForAdmin = useCallback(
    (assignmentId, adminId, groups = [], courses = []) => {
      const list = resolveAdminAssignments(
        assignments,
        submissionsByKey,
        adminId,
        usersById,
        Date.now(),
        groups,
        courses,
      )
      return list.find((item) => item.id === assignmentId) ?? null
    },
    [assignments, submissionsByKey, usersById],
  )

  // --- Student submission action ---
  const confirmSubmission = useCallback(
    ({ assignmentId, studentId, note = '' }) => {
      const assignment = assignments.find((item) => item.id === assignmentId)
      if (!assignment) {
        return { ok: false, error: 'Assignment not found.' }
      }
      if (!assignment.assignedStudentIds.includes(studentId)) {
        return { ok: false, error: 'You are not assigned to this coursework.' }
      }
      if (assignment.submissionType === 'group') {
        return {
          ok: false,
          error: 'Group assignments cannot be acknowledged individually.',
        }
      }

      const key = makeSubmissionKey(assignmentId, studentId)
      if (submissionsByKey[key]) {
        return {
          ok: false,
          duplicate: true,
          error: 'This assignment has already been submitted and locked.',
          submission: submissionsByKey[key],
        }
      }

      const now = new Date()
      const isLate = now.getTime() > new Date(assignment.dueDate).getTime()
      const submissionRecord = {
        submissionId: generateSubmissionId(assignment.courseCode, studentId),
        assignmentId,
        studentId,
        submittedAt: now.toISOString(),
        isLate,
        note: note.trim(),
      }

      const nextMap = {
        ...submissionsByKey,
        [key]: submissionRecord,
      }
      saveSubmissionsMap(nextMap)
      setSubmissionsByKey(nextMap)

      return { ok: true, submission: submissionRecord }
    },
    [assignments, submissionsByKey],
  )

  // --- Shared group submission selector & leader-only acknowledgement ---
  const getGroupSubmission = useCallback(
    (assignmentId, groupId) => {
      if (!assignmentId || !groupId) return null
      return submissionsByKey[makeGroupSubmissionKey(assignmentId, groupId)] ?? null
    },
    [submissionsByKey],
  )

  const confirmGroupSubmission = useCallback(
    ({ assignmentId, group, studentId, note = '', courses = [] }) => {
      const assignment = assignments.find((item) => item.id === assignmentId)
      if (
        assignment &&
        assignment.courseId &&
        Array.isArray(courses) &&
        courses.length > 0
      ) {
        const matchedCourse = courses.find((c) => c?.id === assignment.courseId)
        if (
          matchedCourse &&
          Array.isArray(matchedCourse.enrolledStudentIds) &&
          !matchedCourse.enrolledStudentIds.includes(studentId)
        ) {
          return {
            ok: false,
            error: 'You are no longer enrolled in this course.',
          }
        }
      }
      const result = acknowledgeGroupSubmissionRecord({
        assignment,
        group,
        studentId,
        submissionsByKey,
        note,
      })
      if (!result.ok) {
        return result
      }

      saveSubmissionsMap(result.submissionsByKey)
      setSubmissionsByKey(result.submissionsByKey)
      return { ok: true, submission: result.submission }
    },
    [assignments, submissionsByKey],
  )

  // --- Admin CRUD actions (strict creator ownership enforced) ---
  const createAssignment = useCallback(
    ({ adminId, payload }) => {
      if (!adminId || usersById[adminId]?.role !== ROLES.ADMIN) {
        return { ok: false, error: 'Only faculty administrators can create assignments.' }
      }

      const normalizedLinks = (payload.driveLinks ?? []).map((link, index) => ({
        id:
          typeof link.id === 'string' && link.id
            ? link.id
            : `link-${payload.courseCode ?? 'asgn'}-${index}`,
        label: link.label.trim(),
        url: link.isDemoPlaceholder ? null : link.url.trim(),
        isDemoPlaceholder: Boolean(link.isDemoPlaceholder),
      }))

      const normalizedTarget =
        payload.assignmentTarget === ASSIGNMENT_TARGETS.ALL ||
        payload.assignmentTarget === ASSIGNMENT_TARGETS.SELECTED
          ? payload.assignmentTarget
          : ASSIGNMENT_TARGETS.SELECTED

      const newAssignment = {
        id: generateAssignmentId(payload.courseCode, assignments),
        ...(payload.courseId ? { courseId: payload.courseId } : {}),
        courseCode: payload.courseCode.trim().toUpperCase(),
        title: payload.title.trim(),
        description: payload.description.trim(),
        rubric: Array.isArray(payload.rubric)
          ? payload.rubric.filter((line) => line.trim()).map((line) => line.trim())
          : [],
        instructorId: adminId,
        dueDate: new Date(payload.dueDate).toISOString(),
        assignmentTarget: normalizedTarget,
        assignedStudentIds: [...new Set(payload.assignedStudentIds ?? [])],
        driveLinks: normalizedLinks,
        oneDriveLink:
          typeof payload.oneDriveLink === 'string' ? payload.oneDriveLink.trim() : '',
        submissionType: payload.submissionType === 'group' ? 'group' : 'individual',
      }

      const nextAssignments = [...assignments, newAssignment]
      saveAssignmentsList(nextAssignments)
      setAssignments(nextAssignments)
      return { ok: true, assignment: newAssignment }
    },
    [assignments, usersById],
  )

  const updateAssignment = useCallback(
    ({ assignmentId, adminId, payload }) => {
      const target = assignments.find((item) => item.id === assignmentId)
      if (!target) {
        return { ok: false, error: 'Assignment not found.' }
      }
      if (target.instructorId !== adminId) {
        return {
          ok: false,
          error: 'You can only edit assignments that you created.',
        }
      }

      const normalizedLinks = Array.isArray(payload.driveLinks)
        ? payload.driveLinks.map((link, index) => ({
          id:
            typeof link.id === 'string' && link.id
              ? link.id
              : `link-${target.id}-${index}`,
          label: link.label.trim(),
          url: link.isDemoPlaceholder ? null : link.url.trim(),
          isDemoPlaceholder: Boolean(link.isDemoPlaceholder),
        }))
        : target.driveLinks ?? []

      // Preserve existing ID, courseId, driveLinks (unless replaced), and submissions intact.
      const updated = {
        ...target,
        courseId: payload.courseId ?? target.courseId,
        courseCode: (payload.courseCode ?? target.courseCode).trim().toUpperCase(),
        title: (payload.title ?? target.title).trim(),
        description: (payload.description ?? target.description).trim(),
        rubric: Array.isArray(payload.rubric)
          ? payload.rubric.filter((line) => line.trim()).map((line) => line.trim())
          : target.rubric ?? [],
        dueDate: payload.dueDate ? new Date(payload.dueDate).toISOString() : target.dueDate,
        assignmentTarget:
          payload.assignmentTarget === ASSIGNMENT_TARGETS.ALL ||
          payload.assignmentTarget === ASSIGNMENT_TARGETS.SELECTED
            ? payload.assignmentTarget
            : target.assignmentTarget ?? ASSIGNMENT_TARGETS.SELECTED,
        assignedStudentIds: Array.isArray(payload.assignedStudentIds)
          ? [...new Set(payload.assignedStudentIds)]
          : target.assignedStudentIds,
        driveLinks: normalizedLinks,
        oneDriveLink:
          payload.oneDriveLink !== undefined
            ? String(payload.oneDriveLink).trim()
            : target.oneDriveLink ?? '',
        submissionType:
          payload.submissionType === 'group' || payload.submissionType === 'individual'
            ? payload.submissionType
            : target.submissionType ?? 'individual',
      }

      const nextAssignments = assignments.map((item) =>
        item.id === assignmentId ? updated : item,
      )
      saveAssignmentsList(nextAssignments)
      setAssignments(nextAssignments)
      return { ok: true, assignment: updated }
    },
    [assignments],
  )

  const deleteAssignment = useCallback(
    ({ assignmentId, adminId }) => {
      const target = assignments.find((item) => item.id === assignmentId)
      if (!target) {
        return { ok: false, error: 'Assignment not found.' }
      }
      if (target.instructorId !== adminId) {
        return {
          ok: false,
          error: 'You can only delete assignments that you created.',
        }
      }

      const nextAssignments = assignments.filter((item) => item.id !== assignmentId)
      const nextSubmissions = {}
      let removedSubmissions = 0

      for (const [key, value] of Object.entries(submissionsByKey)) {
        if (value.assignmentId === assignmentId) {
          removedSubmissions += 1
        } else {
          nextSubmissions[key] = value
        }
      }

      saveAssignmentsList(nextAssignments)
      saveSubmissionsMap(nextSubmissions)
      setAssignments(nextAssignments)
      setSubmissionsByKey(nextSubmissions)

      return { ok: true, removedSubmissions, deletedTitle: target.title }
    },
    [assignments, submissionsByKey],
  )

  const value = useMemo(
    () => ({
      assignments,
      submissionsByKey,
      usersById,
      students,
      attachCourseIds,
      syncCourseEnrollment,
      getAssignmentsForStudent,
      getAssignmentByIdForStudent,
      getAssignmentsForAdmin,
      getAssignmentByIdForAdmin,
      getGroupSubmission,
      confirmSubmission,
      confirmGroupSubmission,
      createAssignment,
      updateAssignment,
      deleteAssignment,
    }),
    [
      assignments,
      submissionsByKey,
      usersById,
      students,
      attachCourseIds,
      syncCourseEnrollment,
      getAssignmentsForStudent,
      getAssignmentByIdForStudent,
      getAssignmentsForAdmin,
      getAssignmentByIdForAdmin,
      getGroupSubmission,
      confirmSubmission,
      confirmGroupSubmission,
      createAssignment,
      updateAssignment,
      deleteAssignment,
    ],
  )

  return (
    <AssignmentContext.Provider value={value}>{children}</AssignmentContext.Provider>
  )
}
