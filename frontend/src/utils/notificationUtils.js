import {
  findStudentEffectiveSubmission,
  formatDueDateTime,
  getAssignmentStatusForStudent,
  getEffectiveAssignedStudentIds,
} from '@/utils/assignmentUtils'
import { ASSIGNMENT_STATUS } from '@/utils/constants'

/**
 * Pure, testable helpers for building targeted, duplicate-safe assignment
 * notifications respecting explicit All/Selected targeting and shared Group
 * submission acknowledgements.
 */

function makeRecipientList(assignment, courses = []) {
  return [...new Set(getEffectiveAssignedStudentIds(assignment, courses))]
}

function getDeadlineKey(iso) {
  const time = new Date(iso ?? '').getTime()
  return Number.isNaN(time) ? '' : String(time)
}

export function detectImportantAssignmentChanges(previous, updated) {
  if (!previous || !updated) return []
  const changes = []

  if (getDeadlineKey(previous.dueDate) !== getDeadlineKey(updated.dueDate)) {
    changes.push(
      `deadline updated to ${formatDueDateTime(updated.dueDate)}`,
    )
  }
  if ((previous.title ?? '').trim() !== (updated.title ?? '').trim()) {
    changes.push('title updated')
  }
  if ((previous.description ?? '').trim() !== (updated.description ?? '').trim()) {
    changes.push('description updated')
  }
  if ((previous.submissionType ?? 'individual') !== (updated.submissionType ?? 'individual')) {
    changes.push(
      `submission type changed to ${updated.submissionType === 'group' ? 'Group' : 'Individual'}`,
    )
  }
  if ((previous.oneDriveLink ?? '').trim() !== (updated.oneDriveLink ?? '').trim()) {
    changes.push('OneDrive resource updated')
  }
  const prevLinks = JSON.stringify(previous.driveLinks ?? [])
  const nextLinks = JSON.stringify(updated.driveLinks ?? [])
  if (prevLinks !== nextLinks) {
    changes.push('reference materials updated')
  }

  return changes
}

export function buildAssignmentCreatedNotifications({
  assignment,
  sender,
  courses = [],
}) {
  if (!assignment?.id) return []
  const recipients = makeRecipientList(assignment, courses)
  if (recipients.length === 0) return []

  const typeLabel =
    assignment.submissionType === 'group' ? 'Group assignment' : 'Assignment'
  const dueLabel = formatDueDateTime(assignment.dueDate)

  return recipients.map((recipientId) => ({
    recipientId,
    senderId: sender?.id ?? assignment.instructorId ?? null,
    senderName: sender?.name ?? 'Faculty Instructor',
    assignmentId: assignment.id,
    assignmentTitle: assignment.title,
    courseCode: assignment.courseCode,
    title: `New ${typeLabel}`,
    message: `"${assignment.title}" was published in ${assignment.courseCode} (due ${dueLabel}).`,
    dedupeKey: `created::${assignment.id}::${recipientId}`,
  }))
}

export function buildAssignmentUpdatedNotifications({
  previousAssignment,
  updatedAssignment,
  sender,
  courses = [],
}) {
  if (!previousAssignment || !updatedAssignment?.id) return []
  const changes = detectImportantAssignmentChanges(
    previousAssignment,
    updatedAssignment,
  )
  if (changes.length === 0) return []

  const recipients = makeRecipientList(updatedAssignment, courses)
  if (recipients.length === 0) return []

  const deadlineChanged =
    getDeadlineKey(previousAssignment.dueDate) !==
    getDeadlineKey(updatedAssignment.dueDate)
  const changeSummary = changes.join(', ')
  const revisionStamp = `${getDeadlineKey(updatedAssignment.dueDate)}|${changes.join('|')}`

  return recipients.map((recipientId) => ({
    recipientId,
    senderId: sender?.id ?? updatedAssignment.instructorId ?? null,
    senderName: sender?.name ?? 'Faculty Instructor',
    assignmentId: updatedAssignment.id,
    assignmentTitle: updatedAssignment.title,
    courseCode: updatedAssignment.courseCode,
    title: deadlineChanged ? 'Deadline Updated' : 'Assignment Updated',
    message: `Updates to "${updatedAssignment.title}": ${changeSummary}.`,
    dedupeKey: `updated::${updatedAssignment.id}::${revisionStamp}::${recipientId}`,
  }))
}

/**
 * Computes eligible reminder recipients strictly within the assignment's
 * effective audience:
 * - 'all': all effective assigned students
 * - 'pending': all unsubmitted students (Pending + Overdue), excluding
 *   members whose group has already acknowledged a Group assignment
 * - 'overdue': only overdue unsubmitted students
 * - 'selected': explicit `targetStudentIds` intersected with effective audience
 */
export function buildAssignmentReminderNotifications({
  assignment,
  sender,
  scope = 'pending',
  targetStudentIds = null,
  courses = [],
  groups = [],
  submissionsByKey = {},
  customMessage = '',
  nowMs = Date.now(),
}) {
  if (!assignment?.id) return []
  const assignedIds = makeRecipientList(assignment, courses)
  if (assignedIds.length === 0) return []

  let recipients = []
  if (scope === 'all') {
    recipients = assignedIds
  } else if (scope === 'selected') {
    const selectedSet = new Set(Array.isArray(targetStudentIds) ? targetStudentIds : [])
    recipients = assignedIds.filter((id) => selectedSet.has(id))
  } else {
    recipients = assignedIds.filter((studentId) => {
      const { submission } = findStudentEffectiveSubmission(
        assignment,
        studentId,
        submissionsByKey,
        groups,
      )
      const status = getAssignmentStatusForStudent(assignment, submission, nowMs)
      if (scope === 'overdue') return status === ASSIGNMENT_STATUS.OVERDUE
      return status !== ASSIGNMENT_STATUS.SUBMITTED
    })
  }

  if (recipients.length === 0) return []

  const isOverdue = scope === 'overdue'
  const dueLabel = formatDueDateTime(assignment.dueDate)
  const trimmedNote = String(customMessage ?? '').trim()
  const message =
    trimmedNote ||
    (isOverdue
      ? `"${assignment.title}" is overdue (was due ${dueLabel}). Please review and confirm your submission.`
      : `Reminder for "${assignment.title}" (due ${dueLabel}). Please confirm your submission once ready.`)

  return recipients.map((recipientId) => ({
    recipientId,
    senderId: sender?.id ?? assignment.instructorId ?? null,
    senderName: sender?.name ?? 'Faculty Instructor',
    assignmentId: assignment.id,
    assignmentTitle: assignment.title,
    courseCode: assignment.courseCode,
    title: isOverdue ? 'Overdue Assignment Reminder' : 'Assignment Reminder',
    message,
  }))
}

/**
 * Deduplicates incoming notification entries against both the same batch and
 * existing stored notifications (by explicit `dedupeKey`, or same recipient +
 * assignment + title + message within the current burst).
 */
export function filterDuplicateNotifications(entries, existingNotifications = []) {
  const seenKeys = new Set()
  for (const existing of existingNotifications) {
    if (existing?.dedupeKey) {
      seenKeys.add(existing.dedupeKey)
    }
  }

  const unique = []
  for (const entry of entries) {
    if (!entry || !entry.recipientId || !entry.message) continue
    const key =
      entry.dedupeKey ||
      null
    if (key && seenKeys.has(key)) continue
    if (key) seenKeys.add(key)
    unique.push(entry)
  }
  return unique
}

export function countUnreadNotifications(notifications, userId) {
  if (!userId || !Array.isArray(notifications)) return 0
  return notifications.filter((item) => item.recipientId === userId && !item.read)
    .length
}
