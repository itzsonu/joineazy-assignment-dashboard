import { ASSIGNMENT_STATUS } from '@/utils/constants'
import {
  findStudentEffectiveSubmission,
  getAssignmentStatusForStudent,
  getCalendarDayDiff,
  isDeadlinePast,
  isValidGoogleDriveUrl,
  isValidOneDriveUrl,
  makeGroupSubmissionKey,
  makeSubmissionKey,
} from '@/utils/assignmentUtils'

/**
 * Returns only assignments created by the specified admin, enriched with
 * live submission counts and completion percentage derived from the single
 * authoritative `buildProfessorAssignmentMonitoring()` calculation.
 */
export function resolveAdminAssignments(
  assignments,
  submissionsByKey,
  adminId,
  usersById,
  nowMs = Date.now(),
  groups = [],
) {
  if (!adminId) return []

  return assignments
    .filter((assignment) => assignment.instructorId === adminId)
    .map((assignment) => {
      const monitoring = buildProfessorAssignmentMonitoring(assignment, {
        groups,
        usersById,
        submissionsByKey,
        nowMs,
      })

      const overdueCount = monitoring.pending.filter((entry) => entry.isOverdue).length
      const pendingCount = monitoring.pendingCount - overdueCount
      const instructor = usersById?.[assignment.instructorId] ?? null

      return {
        ...assignment,
        instructorName: instructor?.name ?? 'Faculty Instructor',
        assignedCount: monitoring.total,
        submittedCount: monitoring.submittedCount,
        pendingCount,
        overdueCount,
        totalPendingIncludingOverdue: monitoring.pendingCount,
        completionPercentage: monitoring.percentage,
        monitoring,
      }
    })
}

/**
 * Builds Professor submission-monitoring metrics and drill-down rows for BOTH
 * Individual and Group assignments directly from existing state (zero fake data).
 * - Individual: scopes strictly to `assignment.assignedStudentIds`.
 * - Group: scopes strictly to course groups containing >= 1 assigned student.
 *   Never counts individual students as separate submissions for Group assignments.
 */
export function buildProfessorAssignmentMonitoring(
  assignment,
  { groups = [], usersById = {}, submissionsByKey = {}, nowMs = Date.now() } = {},
) {
  if (!assignment) {
    return {
      mode: 'individual',
      total: 0,
      submittedCount: 0,
      pendingCount: 0,
      percentage: 0,
      submitted: [],
      pending: [],
    }
  }

  const assignedIds = Array.isArray(assignment.assignedStudentIds)
    ? [...new Set(assignment.assignedStudentIds)]
    : []
  const isOverdueNow = isDeadlinePast(assignment.dueDate, nowMs)

  if (assignment.submissionType === 'group') {
    const assignedSet = new Set(assignedIds)
    const eligibleGroups = (Array.isArray(groups) ? groups : []).filter((group) => {
      if (!group || !assignment.courseId || group.courseId !== assignment.courseId) {
        return false
      }
      const members = Array.isArray(group.memberIds) ? group.memberIds : []
      return members.some((memberId) => assignedSet.has(memberId))
    })

    // Track every assigned student who belongs to an eligible group.
    const groupedAssignedStudents = new Set()
    for (const group of eligibleGroups) {
      const members = Array.isArray(group.memberIds) ? group.memberIds : []
      for (const memberId of members) {
        if (assignedSet.has(memberId)) {
          groupedAssignedStudents.add(memberId)
        }
      }
    }

    // Assigned students without any group remain visible as outstanding pending units.
    const ungroupedStudentIds = assignedIds.filter(
      (studentId) => !groupedAssignedStudents.has(studentId),
    )

    const submitted = []
    const pending = []

    for (const group of eligibleGroups) {
      const members = Array.isArray(group.memberIds) ? group.memberIds : []
      const leaderName = usersById?.[group.leaderId]?.name ?? group.leaderId
      const memberNames = members.map((id) => usersById?.[id]?.name ?? id)
      const sub =
        submissionsByKey[makeGroupSubmissionKey(assignment.id, group.id)] ?? null

      if (sub && sub.submittedAt) {
        const isLate = Boolean(sub.isLate)
        submitted.push({
          id: group.id,
          entryType: 'group',
          name: group.name,
          leaderId: group.leaderId,
          leaderName,
          memberIds: members,
          memberNames,
          submittedBy: sub.submittedBy,
          submittedByName: usersById?.[sub.submittedBy]?.name ?? leaderName,
          submittedAt: sub.submittedAt,
          isLate,
          timingLabel: isLate ? 'Late' : 'On-time',
          status: 'Submitted',
          submission: sub,
        })
      } else {
        pending.push({
          id: group.id,
          entryType: 'group',
          name: group.name,
          leaderId: group.leaderId,
          leaderName,
          memberIds: members,
          memberNames,
          deadline: assignment.dueDate,
          isOverdue: isOverdueNow,
          status: 'Pending',
          pendingLabel: 'Pending acknowledgement',
        })
      }
    }

    for (const studentId of ungroupedStudentIds) {
      const student = usersById?.[studentId] ?? null
      pending.push({
        id: `ungrouped-${studentId}`,
        entryType: 'ungrouped',
        studentId,
        name: student?.name ?? studentId,
        email: student?.email ?? '',
        student,
        deadline: assignment.dueDate,
        isOverdue: isOverdueNow,
        status: 'Pending',
        pendingLabel: 'Not in a group – pending group formation',
      })
    }

    const total = eligibleGroups.length + ungroupedStudentIds.length
    const submittedCount = submitted.length
    const pendingCount = pending.length
    const percentage = total > 0 ? Math.round((submittedCount / total) * 100) : 0

    return {
      mode: 'group',
      total,
      submittedCount,
      pendingCount,
      ungroupedCount: ungroupedStudentIds.length,
      groupCount: eligibleGroups.length,
      percentage,
      submitted,
      pending,
    }
  }

  // Individual assignment monitoring (strictly assignment.assignedStudentIds).
  const submitted = []
  const pending = []

  for (const studentId of assignedIds) {
    const student = usersById?.[studentId] ?? null
    const name = student?.name ?? studentId
    const sub = submissionsByKey[makeSubmissionKey(assignment.id, studentId)] ?? null

    if (sub && sub.submittedAt) {
      const isLate = Boolean(sub.isLate)
      submitted.push({
        id: studentId,
        studentId,
        name,
        email: student?.email ?? '',
        student,
        submittedAt: sub.submittedAt,
        isLate,
        timingLabel: isLate ? 'Late' : 'On-time',
        status: 'Submitted',
        submission: sub,
      })
    } else {
      pending.push({
        id: studentId,
        studentId,
        name,
        email: student?.email ?? '',
        student,
        deadline: assignment.dueDate,
        isOverdue: isOverdueNow,
        status: 'Pending',
      })
    }
  }

  const total = assignedIds.length
  const submittedCount = submitted.length
  const pendingCount = pending.length
  const percentage = total > 0 ? Math.round((submittedCount / total) * 100) : 0

  return {
    mode: 'individual',
    total,
    submittedCount,
    pendingCount,
    percentage,
    submitted,
    pending,
  }
}

/**
 * Computes aggregate KPI metrics strictly for the logged-in admin's own assignments,
 * reusing each assignment's authoritative monitoring counts (consistent across all pages).
 */
export function computeAdminDashboardStats(
  adminAssignments,
  submissionsByKey,
  usersById,
  nowMs = Date.now(),
  groups = [],
) {
  const totalAssignments = adminAssignments.length
  const uniqueAssignedStudentIds = new Set()
  let totalSlots = 0
  let submitted = 0
  let pending = 0
  let overdue = 0
  const overdueFollowUps = []

  for (const assignment of adminAssignments) {
    const monitoring =
      assignment.monitoring ??
      buildProfessorAssignmentMonitoring(assignment, {
        groups,
        usersById,
        submissionsByKey,
        nowMs,
      })

    const assignmentOverdue = monitoring.pending.filter((entry) => entry.isOverdue).length
    totalSlots += monitoring.total
    submitted += monitoring.submittedCount
    pending += monitoring.pendingCount - assignmentOverdue
    overdue += assignmentOverdue

    for (const studentId of assignment.assignedStudentIds ?? []) {
      uniqueAssignedStudentIds.add(studentId)
      const { submission } = findStudentEffectiveSubmission(
        assignment,
        studentId,
        submissionsByKey,
        groups,
      )
      const status = getAssignmentStatusForStudent(assignment, submission, nowMs)
      if (status === ASSIGNMENT_STATUS.OVERDUE) {
        const student = usersById?.[studentId] ?? null
        const dayDiff = getCalendarDayDiff(assignment.dueDate, nowMs)
        const daysOverdue = Math.max(1, dayDiff === null ? 1 : Math.abs(dayDiff))
        overdueFollowUps.push({
          key: makeSubmissionKey(assignment.id, studentId),
          assignmentId: assignment.id,
          courseCode: assignment.courseCode,
          assignmentTitle: assignment.title,
          studentId,
          studentName: student?.name ?? studentId,
          student,
          daysOverdue,
        })
      }
    }
  }

  const completionPercentage =
    totalSlots > 0 ? Number(((submitted / totalSlots) * 100).toFixed(1)) : 0

  return {
    totalAssignments,
    totalAssignedStudents: uniqueAssignedStudentIds.size,
    totalSlots,
    submitted,
    pending,
    overdue,
    completionPercentage,
    overdueFollowUps: overdueFollowUps.sort((a, b) => b.daysOverdue - a.daysOverdue),
  }
}

/**
 * Builds the per-assignment student tracking table containing EVERY assigned
 * student, reflecting both Individual and shared Group acknowledgements.
 */
export function buildAssignmentTrackingRows(
  assignment,
  usersById,
  submissionsByKey,
  nowMs = Date.now(),
  groups = [],
) {
  if (!assignment) return []

  return (assignment.assignedStudentIds ?? []).map((studentId) => {
    const student = usersById?.[studentId] ?? null
    const { group, submission } = findStudentEffectiveSubmission(
      assignment,
      studentId,
      submissionsByKey,
      groups,
    )
    const status = getAssignmentStatusForStudent(assignment, submission, nowMs)
    const isGroup = assignment.submissionType === 'group'

    return {
      studentId,
      studentName: student?.name ?? studentId,
      studentEmail: student?.email ?? '',
      student,
      group,
      status,
      submission,
      submittedAt: submission?.submittedAt ?? null,
      isLateSubmission: Boolean(submission?.isLate),
      statusNote:
        isGroup && !group
          ? 'Not in a group – pending group formation'
          : isGroup && group && !submission
            ? `Group: ${group.name} (pending leader acknowledgement)`
            : '',
    }
  })
}

/**
 * Computes individual completion stats for all students scoped strictly
 * to the logged-in admin's own created assignments, reflecting BOTH Individual
 * and Group acknowledgements (each student sees their group's shared status once).
 */
export function computeStudentRosterStats(
  adminAssignments,
  students,
  submissionsByKey,
  nowMs = Date.now(),
  groups = [],
) {
  return students.map((student) => {
    let assigned = 0
    let submitted = 0
    let pending = 0
    let overdue = 0

    for (const assignment of adminAssignments) {
      if (!assignment.assignedStudentIds.includes(student.id)) continue
      assigned += 1
      const { submission } = findStudentEffectiveSubmission(
        assignment,
        student.id,
        submissionsByKey,
        groups,
      )
      const status = getAssignmentStatusForStudent(assignment, submission, nowMs)
      if (status === ASSIGNMENT_STATUS.SUBMITTED) submitted += 1
      else if (status === ASSIGNMENT_STATUS.OVERDUE) overdue += 1
      else pending += 1
    }

    const percentage = assigned > 0 ? Math.round((submitted / assigned) * 100) : 0
    return {
      student,
      assigned,
      submitted,
      pending,
      overdue,
      percentage,
    }
  })
}

/**
 * Validates the Create / Edit assignment form fields.
 * Ensures Drive URLs are valid HTTPS Google Drive/Docs links unless explicitly
 * marked as demo placeholders (never fabricates file IDs).
 */
export function validateAssignmentForm(form) {
  const errors = {}
  const driveLinkErrors = []

  if (!form.courseCode?.trim()) {
    errors.courseCode = 'Course code is required (e.g., CS-420).'
  }
  if (!form.title?.trim()) {
    errors.title = 'Assignment title is required.'
  }
  if (!form.description?.trim()) {
    errors.description = 'Description is required.'
  }
  if (!form.dueDate?.trim()) {
    errors.dueDate = 'Please select a due date and time.'
  } else if (Number.isNaN(new Date(form.dueDate).getTime())) {
    errors.dueDate = 'Enter a valid due date and time.'
  }

  if (!Array.isArray(form.assignedStudentIds) || form.assignedStudentIds.length === 0) {
    errors.assignedStudentIds = 'Assign this coursework to at least one student.'
  }

  const trimmedOneDrive = String(form.oneDriveLink ?? '').trim()
  if (trimmedOneDrive && !isValidOneDriveUrl(trimmedOneDrive)) {
    errors.oneDriveLink =
      'Enter a valid HTTPS OneDrive or SharePoint link (onedrive.live.com, 1drv.ms, or *.sharepoint.com).'
  }

  if (
    form.submissionType !== undefined &&
    form.submissionType !== 'individual' &&
    form.submissionType !== 'group'
  ) {
    errors.submissionType = 'Select Individual or Group submission type.'
  }

  const links = Array.isArray(form.driveLinks) ? form.driveLinks : []
  links.forEach((link, idx) => {
    const label = (link.label ?? '').trim()
    const url = (link.url ?? '').trim()
    const isDemo = Boolean(link.isDemoPlaceholder)

    if (!label && !url && !isDemo) {
      driveLinkErrors[idx] = 'Enter a resource label or remove this row.'
    } else if (!label) {
      driveLinkErrors[idx] = 'Resource display label is required.'
    } else if (!isDemo && url && !isValidGoogleDriveUrl(url)) {
      driveLinkErrors[idx] =
        'Use a valid https://drive.google.com or https://docs.google.com share link, or mark as Demo placeholder.'
    } else if (!isDemo && !url) {
      driveLinkErrors[idx] =
        'Paste a valid Google Drive share URL or check Demo placeholder.'
    }
  })

  if (driveLinkErrors.some(Boolean)) {
    errors.driveLinks = driveLinkErrors
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

export function validateCourseAssignmentForm(
  { title, description, deadlineDate, deadlineTime, oneDriveLink, submissionType },
  { requireOneDrive = true } = {},
) {
  const errors = {}

  if (!String(title ?? '').trim()) {
    errors.title = 'Assignment title is required.'
  }

  if (!String(description ?? '').trim()) {
    errors.description = 'Description is required.'
  }

  if (!String(deadlineDate ?? '').trim()) {
    errors.deadlineDate = 'Deadline date is required.'
  }

  if (!String(deadlineTime ?? '').trim()) {
    errors.deadlineTime = 'Deadline time is required.'
  }

  if (deadlineDate && deadlineTime) {
    const combined = new Date(`${deadlineDate}T${deadlineTime}`)
    if (Number.isNaN(combined.getTime())) {
      errors.deadlineDate = 'Enter a valid deadline date and time.'
    }
  }

  const trimmedLink = String(oneDriveLink ?? '').trim()
  if (!trimmedLink) {
    if (requireOneDrive) {
      errors.oneDriveLink = 'OneDrive link is required.'
    }
  } else if (!isValidOneDriveUrl(trimmedLink)) {
    errors.oneDriveLink =
      'Enter a valid HTTPS OneDrive or SharePoint link (onedrive.live.com, 1drv.ms, or *.sharepoint.com).'
  }

  if (submissionType !== 'individual' && submissionType !== 'group') {
    errors.submissionType = 'Select Individual or Group submission type.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

export function splitIsoToDateAndTime(isoString) {
  if (!isoString) return { date: '', time: '' }
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return { date: '', time: '' }
  const pad = (n) => String(n).padStart(2, '0')
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}

export function generateAssignmentId(courseCode, existingAssignments) {
  const base =
    (courseCode ?? 'ASGN')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') || 'ASGN'

  const existingIds = new Set(existingAssignments.map((item) => item.id))
  if (!existingIds.has(base)) return base

  let suffix = 2
  while (existingIds.has(`${base}-${suffix}`)) {
    suffix += 1
  }
  return `${base}-${suffix}`
}

export function toDatetimeLocalValue(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection
 * by prefixing leading =, +, -, @, tab, or CR characters with a single quote.
 */
export function escapeCsvCell(value) {
  let str = String(value ?? '')
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replaceAll('"', '""')}"`
}

export function buildTrackingCsvContent(rows) {
  const header = [
    'Student ID',
    'Student Name',
    'Email',
    'Status',
    'Submitted At',
    'Late',
    'Note',
  ]
  const lines = [
    header.map(escapeCsvCell).join(','),
    ...rows.map((row) =>
      [
        row.studentId,
        row.studentName,
        row.studentEmail,
        row.status,
        row.submittedAt ?? '',
        row.isLateSubmission ? 'Yes' : 'No',
        row.submission?.note ?? '',
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ]
  return lines.join('\n')
}

export function exportTrackingCsv(assignment, rows) {
  const csvContent = buildTrackingCsvContent(rows)
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${assignment.courseCode}_submissions.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
