import { ASSIGNMENT_STATUS, ASSIGNMENT_TARGETS, SORT_OPTIONS } from '@/utils/constants'

function parseLocalCalendarDate(value) {
  if (!value) return null
  if (typeof value === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
    if (match) {
      return {
        year: Number(match[1]),
        month: Number(match[2]) - 1,
        day: Number(match[3]),
      }
    }
  }
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  }
}

function calendarOrdinal({ year, month, day }) {
  return Math.floor(Date.UTC(year, month, day) / 86400000)
}

export function getCalendarDayDiff(isoString, nowMs = Date.now()) {
  const dueDate = parseLocalCalendarDate(isoString)
  const nowDate = parseLocalCalendarDate(new Date(nowMs))
  if (!dueDate || !nowDate) return null
  return calendarOrdinal(dueDate) - calendarOrdinal(nowDate)
}

export function makeSubmissionKey(assignmentId, studentId) {
  return `${assignmentId}::${studentId}`
}

export function makeGroupSubmissionKey(assignmentId, groupId) {
  return `${assignmentId}::group::${groupId}`
}

export function getAssignmentStatusForStudent(
  assignment,
  submission,
  nowMs = Date.now(),
) {
  if (submission && submission.submittedAt) {
    return ASSIGNMENT_STATUS.SUBMITTED
  }
  if (isDeadlinePast(assignment.dueDate, nowMs)) {
    return ASSIGNMENT_STATUS.OVERDUE
  }
  return ASSIGNMENT_STATUS.PENDING
}

/**
 * Finds the student's authoritative submission record:
 * - Group assignments: looks up `{assignmentId}::group::{groupId}` for the student's course group.
 * - Individual assignments: looks up `{assignmentId}::{studentId}`.
 */
export function findStudentEffectiveSubmission(
  assignment,
  studentId,
  submissionsByKey = {},
  groups = [],
) {
  if (!assignment || !studentId) {
    return { group: null, submission: null }
  }

  if (assignment.submissionType === 'group') {
    const courseGroup =
      (Array.isArray(groups) ? groups : []).find(
        (group) =>
          group &&
          assignment.courseId &&
          group.courseId === assignment.courseId &&
          Array.isArray(group.memberIds) &&
          group.memberIds.includes(studentId),
      ) ?? null
    const submission = courseGroup
      ? submissionsByKey[makeGroupSubmissionKey(assignment.id, courseGroup.id)] ?? null
      : null
    return { group: courseGroup, submission }
  }

  return {
    group: null,
    submission: submissionsByKey[makeSubmissionKey(assignment.id, studentId)] ?? null,
  }
}

/**
 * Returns the effective student list for an assignment.
 * - `assignmentTarget === 'all'`: resolves dynamically from the matching course's
 *   current `enrolledStudentIds` so newly enrolled students automatically receive
 *   the assignment and removed students are excluded.
 * - `assignmentTarget === 'selected'` (and safe legacy fallback without an explicit
 *   target): keeps ONLY explicitly selected student IDs who remain enrolled in the
 *   course. Newly enrolled students are NEVER added and removed students are excluded.
 */
export function getEffectiveAssignedStudentIds(assignment, courses = []) {
  if (!assignment) return []
  const baseIds = Array.isArray(assignment.assignedStudentIds)
    ? [...new Set(assignment.assignedStudentIds)]
    : []
  if (!assignment.courseId || !Array.isArray(courses) || courses.length === 0) {
    return baseIds
  }
  const matchedCourse = courses.find((course) => course?.id === assignment.courseId)
  if (!matchedCourse || !Array.isArray(matchedCourse.enrolledStudentIds)) {
    return baseIds
  }
  if (assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL) {
    return [...new Set(matchedCourse.enrolledStudentIds)]
  }
  const enrolledSet = new Set(matchedCourse.enrolledStudentIds)
  return baseIds.filter((id) => enrolledSet.has(id))
}

export function resolveStudentAssignments(
  assignments,
  submissionsByKey,
  studentId,
  usersById,
  nowMs = Date.now(),
  groups = [],
  courses = [],
) {
  if (!studentId) return []

  return assignments
    .filter((assignment) =>
      getEffectiveAssignedStudentIds(assignment, courses).includes(studentId),
    )
    .map((assignment) => {
      const { group, submission } = findStudentEffectiveSubmission(
        assignment,
        studentId,
        submissionsByKey,
        groups,
      )
      const status = getAssignmentStatusForStudent(assignment, submission, nowMs)
      const instructor = usersById?.[assignment.instructorId] ?? null
      const acknowledgedByName =
        assignment.submissionType === 'group' && submission?.submittedBy
          ? usersById?.[submission.submittedBy]?.name ?? submission.submittedBy
          : null

      return {
        ...assignment,
        instructorName: instructor?.name ?? 'Faculty Instructor',
        instructorInitials: instructor?.initials ?? 'FI',
        group,
        submission,
        acknowledgedByName,
        status,
        isLateSubmission: Boolean(submission?.isLate),
      }
    })
}

export function computeProgressStats(studentAssignments) {
  const total = studentAssignments.length
  let submitted = 0
  let pending = 0
  let overdue = 0

  for (const item of studentAssignments) {
    if (item.status === ASSIGNMENT_STATUS.SUBMITTED) submitted += 1
    else if (item.status === ASSIGNMENT_STATUS.OVERDUE) overdue += 1
    else pending += 1
  }

  const percentage = total > 0 ? Math.round((submitted / total) * 100) : 0
  return { total, submitted, pending, overdue, percentage }
}

export function filterAndSortAssignments(
  list,
  { query = '', status = 'All', sortBy = SORT_OPTIONS.DUE_ASC } = {},
) {
  const normalizedQuery = query.trim().toLowerCase()

  const filtered = list.filter((item) => {
    const matchesStatus = status === 'All' || item.status === status
    if (!matchesStatus) return false

    if (!normalizedQuery) return true
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.courseCode.toLowerCase().includes(normalizedQuery) ||
      item.description.toLowerCase().includes(normalizedQuery) ||
      (item.instructorName ?? '').toLowerCase().includes(normalizedQuery)
    )
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === SORT_OPTIONS.DUE_DESC) {
      return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()
    }
    if (sortBy === SORT_OPTIONS.CODE_ASC) {
      return a.courseCode.localeCompare(b.courseCode)
    }
    // Canonical default: strict chronological ascending due date.
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  })
}

export function formatDueDate(isoString) {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return 'TBD'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(date)
}

export function formatDueDateTime(isoString) {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return 'TBD'
  const dayPart = formatDueDate(isoString)
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date)
  return `${dayPart} · ${timePart}`
}

export function formatTimestamp(isoString) {
  return formatDueDateTime(isoString)
}

export function getRelativeDeadline(isoString, status, nowMs = Date.now()) {
  if (status === ASSIGNMENT_STATUS.SUBMITTED) {
    return 'Submitted'
  }
  const diffDays = getCalendarDayDiff(isoString, nowMs)
  if (diffDays === null) return ''
  if (status === ASSIGNMENT_STATUS.OVERDUE || diffDays < 0) {
    const daysLate = Math.abs(diffDays)
    if (daysLate === 1) return 'Overdue'
    return `${daysLate} days overdue`
  }
  if (diffDays === 0) return 'Due today'
  if (diffDays === 1) return '1 day left'
  return `${diffDays} days left`
}

export function getAssignmentResourceLinks(assignment) {
  const list = []
  if (isValidOneDriveUrl(assignment?.oneDriveLink)) {
    list.push({
      id: `onedrive-${assignment.id ?? 'asgn'}`,
      label: 'OneDrive Resource',
      url: assignment.oneDriveLink.trim(),
      provider: 'onedrive',
      isDemoPlaceholder: false,
    })
  }
  const driveLinks = Array.isArray(assignment?.driveLinks) ? assignment.driveLinks : []
  for (let i = 0; i < driveLinks.length; i += 1) {
    const link = driveLinks[i]
    if (!link) continue
    list.push({
      ...link,
      id: link.id ?? `link-${assignment?.id ?? 'asgn'}-${i}`,
      provider: link.isDemoPlaceholder
        ? link.placeholderProvider === 'onedrive'
          ? 'onedrive'
          : null
        : getResourceProvider(link.url),
    })
  }
  return list
}

export function countAssignmentResources(assignment) {
  return getAssignmentResourceLinks(assignment).length
}

export function formatDriveLinkCount(count, { hasOneDrive = false, hasDrive = true } = {}) {
  if (hasOneDrive && !hasDrive) {
    return `${count} ${count === 1 ? 'OneDrive link' : 'OneDrive links'}`
  }
  if (hasOneDrive && hasDrive) {
    return `${count} ${count === 1 ? 'resource link' : 'resource links'}`
  }
  return `${count} ${count === 1 ? 'Drive link' : 'Drive links'}`
}

/**
 * Checks whether a resource URL is a valid HTTPS Google Drive / Docs share link
 * (and rejects fabricated placeholder IDs).
 */
export function isValidGoogleDriveUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol !== 'https:') return false
    const allowedHosts = ['drive.google.com', 'docs.google.com']
    if (!allowedHosts.includes(parsed.hostname.toLowerCase())) return false
    if (parsed.pathname.includes('joineazy-')) return false
    return true
  } catch {
    return false
  }
}

export function isValidOneDriveUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    const isOneDriveHost =
      host === 'onedrive.live.com' ||
      host === '1drv.ms' ||
      host === 'sharepoint.com' ||
      host.endsWith('.sharepoint.com')
    if (!isOneDriveHost) return false
    // Reject bare provider homepages (e.g., https://onedrive.live.com/) that do not reference a resource.
    if (host === 'onedrive.live.com' && (parsed.pathname === '/' || !parsed.pathname) && !parsed.search) {
      return false
    }
    return true
  } catch {
    return false
  }
}

export function getResourceProvider(url) {
  if (isValidOneDriveUrl(url)) return 'onedrive'
  if (isValidGoogleDriveUrl(url)) return 'gdrive'
  return null
}

export function isValidResourceUrl(url) {
  return getResourceProvider(url) !== null
}

export function isDeadlinePast(isoString, nowMs = Date.now()) {
  const time = new Date(isoString).getTime()
  if (Number.isNaN(time)) return false
  return nowMs > time
}

export function generateSubmissionId(courseCode, studentId) {
  const codeNum = (courseCode ?? 'ASGN').replace(/\D/g, '') || '000'
  const studentSuffix = (studentId ?? '00').slice(-2)
  const nonce = String(Date.now()).slice(-2)
  return `SUB-${codeNum}-${studentSuffix}${nonce}`
}

export function generateGroupSubmissionId(courseCode, groupId, nowMs = Date.now()) {
  const codeNum = (courseCode ?? 'ASGN').replace(/\D/g, '') || '000'
  const groupSuffix = String(groupId ?? 'grp')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(-4)
    .toUpperCase()
  const nonce = String(nowMs).slice(-4)
  return `SUB-GRP-${codeNum}-${groupSuffix}-${nonce}`
}

/**
 * Validates and builds one authoritative shared group submission record keyed by
 * `{assignmentId}::group::{groupId}`.
 * - Enforces Group assignment type, course match, membership, and leader-only authority.
 * - Prevents duplicate acknowledgements.
 * - Evaluates `isLate` using the exact deadline timestamp.
 */
export function acknowledgeGroupSubmissionRecord({
  assignment,
  group,
  studentId,
  submissionsByKey = {},
  note = '',
  nowMs = Date.now(),
}) {
  if (!assignment) {
    return { ok: false, error: 'Assignment not found.' }
  }
  if (assignment.submissionType !== 'group') {
    return {
      ok: false,
      error: 'This assignment does not use group acknowledgement.',
    }
  }
  if (!group) {
    return {
      ok: false,
      error: 'You are not part of any group. Create or join one to submit this assignment.',
    }
  }
  if (assignment.courseId && group.courseId !== assignment.courseId) {
    return {
      ok: false,
      error: 'This group does not belong to the assignment course.',
    }
  }
  if (!Array.isArray(group.memberIds) || !group.memberIds.includes(studentId)) {
    return {
      ok: false,
      error: 'You are not a member of this group.',
    }
  }
  if (group.leaderId !== studentId) {
    return {
      ok: false,
      error: 'Only the group leader can acknowledge this group assignment.',
    }
  }

  const key = makeGroupSubmissionKey(assignment.id, group.id)
  if (submissionsByKey[key]) {
    return {
      ok: false,
      duplicate: true,
      error: 'This group assignment has already been acknowledged.',
      submission: submissionsByKey[key],
    }
  }

  const submission = {
    submissionId: generateGroupSubmissionId(assignment.courseCode, group.id, nowMs),
    assignmentId: assignment.id,
    groupId: group.id,
    courseId: assignment.courseId ?? group.courseId,
    submittedBy: studentId,
    submittedAt: new Date(nowMs).toISOString(),
    isLate: isDeadlinePast(assignment.dueDate, nowMs),
    note: String(note ?? '').trim(),
  }

  return {
    ok: true,
    key,
    submission,
    submissionsByKey: {
      ...submissionsByKey,
      [key]: submission,
    },
  }
}
