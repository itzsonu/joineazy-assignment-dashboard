import { useCallback, useEffect, useMemo, useState } from 'react'
import { SEEDED_ASSIGNMENTS, SEEDED_USERS } from '@/data'
import { loadSubmissionsMap, saveSubmissionsMap } from '@/services/submissionService'
import { STORAGE_KEYS } from '@/utils/constants'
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
  const [assignments] = useState(SEEDED_ASSIGNMENTS)
  const [submissionsByKey, setSubmissionsByKey] = useState(() => loadSubmissionsMap())

  // Sync confirmed submissions across open tabs cleanly.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === STORAGE_KEYS.SUBMISSIONS) {
        setSubmissionsByKey(loadSubmissionsMap())
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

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

  /**
   * Confirms a student submission atomically.
   * Rejects duplicate submissions or unassigned student/assignment pairs.
   */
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

  const value = useMemo(
    () => ({
      assignments,
      submissionsByKey,
      usersById: USERS_BY_ID,
      getAssignmentsForStudent,
      getAssignmentByIdForStudent,
      confirmSubmission,
    }),
    [
      assignments,
      submissionsByKey,
      getAssignmentsForStudent,
      getAssignmentByIdForStudent,
      confirmSubmission,
    ],
  )

  return (
    <AssignmentContext.Provider value={value}>{children}</AssignmentContext.Provider>
  )
}
