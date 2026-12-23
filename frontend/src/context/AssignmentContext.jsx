import { useCallback, useEffect, useMemo, useState } from 'react'
import { SEEDED_USERS, STUDENT_USERS } from '@/data'
import {
  loadAssignmentsList,
  saveAssignmentsList,
} from '@/services/assignmentService'
import {
  loadSubmissionsMap,
  saveSubmissionsMap,
} from '@/services/submissionService'
import { STORAGE_KEYS } from '@/utils/constants'
import {
  generateAssignmentId,
  resolveAdminAssignments,
} from '@/utils/adminUtils'
import {
  generateSubmissionId,
  makeSubmissionKey,
  resolveStudentAssignments,
} from '@/utils/assignmentUtils'
import { AssignmentContext } from './assignmentContextValue.js'

const USERS_BY_ID = Object.freeze(
  SEEDED_USERS.reduce((acc, user) => {
    acc[user.id] = user
    return acc
  }, {}),
)

export function AssignmentProvider({ children }) {
  const [assignments, setAssignments] = useState(() => loadAssignmentsList())
  const [submissionsByKey, setSubmissionsByKey] = useState(() => loadSubmissionsMap())

  // Keep open browser tabs synchronized across both assignments & submissions.
  useEffect(() => {
    function handleStorage(event) {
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

  // --- Student selectors (strictly scoped to assigned studentId) ---
  const getAssignmentsForStudent = useCallback(
    (studentId) =>
      resolveStudentAssignments(
        assignments,
        submissionsByKey,
        studentId,
        USERS_BY_ID,
      ),
    [assignments, submissionsByKey],
  )

  const getAssignmentByIdForStudent = useCallback(
    (assignmentId, studentId) => {
      const list = resolveStudentAssignments(
        assignments,
        submissionsByKey,
        studentId,
        USERS_BY_ID,
      )
      return list.find((item) => item.id === assignmentId) ?? null
    },
    [assignments, submissionsByKey],
  )

  // --- Admin selectors (strictly scoped to creator instructorId) ---
  const getAssignmentsForAdmin = useCallback(
    (adminId) =>
      resolveAdminAssignments(
        assignments,
        submissionsByKey,
        adminId,
        USERS_BY_ID,
      ),
    [assignments, submissionsByKey],
  )

  const getAssignmentByIdForAdmin = useCallback(
    (assignmentId, adminId) => {
      const list = resolveAdminAssignments(
        assignments,
        submissionsByKey,
        adminId,
        USERS_BY_ID,
      )
      return list.find((item) => item.id === assignmentId) ?? null
    },
    [assignments, submissionsByKey],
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

  // --- Admin CRUD actions (strict creator ownership enforced) ---
  const createAssignment = useCallback(
    ({ adminId, payload }) => {
      if (!adminId || USERS_BY_ID[adminId]?.role !== 'admin') {
        return { ok: false, error: 'Only faculty administrators can create assignments.' }
      }

      const normalizedLinks = (payload.driveLinks ?? []).map((link) => ({
        label: link.label.trim(),
        url: link.isDemoPlaceholder ? null : link.url.trim(),
        isDemoPlaceholder: Boolean(link.isDemoPlaceholder),
      }))

      const newAssignment = {
        id: generateAssignmentId(payload.courseCode, assignments),
        courseCode: payload.courseCode.trim().toUpperCase(),
        title: payload.title.trim(),
        description: payload.description.trim(),
        rubric: Array.isArray(payload.rubric)
          ? payload.rubric.filter((line) => line.trim()).map((line) => line.trim())
          : [],
        instructorId: adminId,
        dueDate: new Date(payload.dueDate).toISOString(),
        assignedStudentIds: [...new Set(payload.assignedStudentIds)],
        driveLinks: normalizedLinks,
      }

      const nextAssignments = [...assignments, newAssignment]
      saveAssignmentsList(nextAssignments)
      setAssignments(nextAssignments)
      return { ok: true, assignment: newAssignment }
    },
    [assignments],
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

      const normalizedLinks = (payload.driveLinks ?? []).map((link) => ({
        label: link.label.trim(),
        url: link.isDemoPlaceholder ? null : link.url.trim(),
        isDemoPlaceholder: Boolean(link.isDemoPlaceholder),
      }))

      // Preserve existing submissions intact; update only assignment metadata & roster.
      const updated = {
        ...target,
        courseCode: payload.courseCode.trim().toUpperCase(),
        title: payload.title.trim(),
        description: payload.description.trim(),
        rubric: Array.isArray(payload.rubric)
          ? payload.rubric.filter((line) => line.trim()).map((line) => line.trim())
          : target.rubric ?? [],
        dueDate: new Date(payload.dueDate).toISOString(),
        assignedStudentIds: [...new Set(payload.assignedStudentIds)],
        driveLinks: normalizedLinks,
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
      usersById: USERS_BY_ID,
      students: STUDENT_USERS,
      getAssignmentsForStudent,
      getAssignmentByIdForStudent,
      getAssignmentsForAdmin,
      getAssignmentByIdForAdmin,
      confirmSubmission,
      createAssignment,
      updateAssignment,
      deleteAssignment,
    }),
    [
      assignments,
      submissionsByKey,
      getAssignmentsForStudent,
      getAssignmentByIdForStudent,
      getAssignmentsForAdmin,
      getAssignmentByIdForAdmin,
      confirmSubmission,
      createAssignment,
      updateAssignment,
      deleteAssignment,
    ],
  )

  return (
    <AssignmentContext.Provider value={value}>{children}</AssignmentContext.Provider>
  )
}
