import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BellRing,
  Download,
  Pencil,
  Receipt,
  Search,
  X,
} from 'lucide-react'
import {
  AdminEmptyState,
  AssignmentFormDrawer,
  SendReminderModal,
} from '@/components/admin'
import {
  Avatar,
  DriveLinkPill,
  ProgressRing,
  StatusBadge,
} from '@/components/common'
import { SubmissionReceiptModal } from '@/components/student'
import { useAssignments, useAuth, useCourses, useGroups, useNotifications, useToast } from '@/hooks'
import {
  buildAssignmentTrackingRows,
  exportTrackingCsv,
} from '@/utils/adminUtils'
import { formatDueDate, formatTimestamp } from '@/utils/assignmentUtils'
import {
  buildAssignmentReminderNotifications,
  buildAssignmentUpdatedNotifications,
} from '@/utils/notificationUtils'
import { ASSIGNMENT_STATUS, ASSIGNMENT_TARGETS, ROUTES } from '@/utils/constants'

export function AdminAssignmentMonitoringPage() {
  const { assignmentId } = useParams()
  const { currentUser } = useAuth()
  const {
    students,
    usersById,
    submissionsByKey,
    getAssignmentByIdForAdmin,
    updateAssignment,
  } = useAssignments()
  const { courses } = useCourses()
  const { groups } = useGroups()
  const { sendNotifications } = useNotifications()
  const { showToast } = useToast()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [editOpen, setEditOpen] = useState(false)
  const [reminderOpen, setReminderOpen] = useState(false)
  const [activeReceiptRow, setActiveReceiptRow] = useState(null)

  // Strict creator isolation: returns null if assignment belongs to another admin.
  const assignment = useMemo(
    () => getAssignmentByIdForAdmin(assignmentId, currentUser?.id, groups, courses),
    [getAssignmentByIdForAdmin, assignmentId, currentUser?.id, groups, courses],
  )

  const allRows = useMemo(
    () =>
      buildAssignmentTrackingRows(
        assignment,
        usersById,
        submissionsByKey,
        Date.now(),
        groups,
        courses,
      ),
    [assignment, usersById, submissionsByKey, groups, courses],
  )

  const visibleRows = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return allRows.filter((row) => {
      if (statusFilter !== 'All' && row.status !== statusFilter) return false
      if (!normalized) return true
      return (
        row.studentName.toLowerCase().includes(normalized) ||
        row.studentId.toLowerCase().includes(normalized)
      )
    })
  }, [allRows, query, statusFilter])

  if (!assignment) {
    return (
      <div className="space-y-5">
        <Link
          to={ROUTES.ADMIN_ASSIGNMENTS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber hover:text-brand-pine"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Assignments
        </Link>
        <AdminEmptyState
          variant="no-assignments"
          title="Assignment unavailable"
          description="This assignment does not exist or belongs to another instructor."
        />
      </div>
    )
  }

  // Always derive tab counts directly from `allRows` so counts match table rows 1:1.
  const rowCounts = {
    all: allRows.length,
    submitted: allRows.filter((r) => r.status === ASSIGNMENT_STATUS.SUBMITTED).length,
    pending: allRows.filter((r) => r.status === ASSIGNMENT_STATUS.PENDING).length,
    overdue: allRows.filter((r) => r.status === ASSIGNMENT_STATUS.OVERDUE).length,
  }
  const filterPills = [
    { key: 'All', label: 'All', count: rowCounts.all },
    {
      key: ASSIGNMENT_STATUS.SUBMITTED,
      label: 'Submitted',
      count: rowCounts.submitted,
    },
    {
      key: ASSIGNMENT_STATUS.PENDING,
      label: 'Pending',
      count: rowCounts.pending,
    },
    {
      key: ASSIGNMENT_STATUS.OVERDUE,
      label: 'Overdue',
      count: rowCounts.overdue,
    },
  ]

  function handleSaveEdit(payload) {
    const previousAssignment = assignment
    const result = updateAssignment({
      assignmentId: assignment.id,
      adminId: currentUser.id,
      payload,
    })
    if (result.ok) {
      const updateEntries = buildAssignmentUpdatedNotifications({
        previousAssignment,
        updatedAssignment: result.assignment,
        sender: currentUser,
        courses,
      })
      if (updateEntries.length > 0) sendNotifications(updateEntries)

      showToast({
        variant: 'success',
        message:
          updateEntries.length > 0
            ? `Updated ${result.assignment.courseCode} and notified ${updateEntries.length} ${updateEntries.length === 1 ? 'student' : 'students'}`
            : `Updated ${result.assignment.courseCode}`,
      })
    }
    return result
  }

  function handleSendReminder({ scope, targetStudentIds, customMessage }) {
    const entries = buildAssignmentReminderNotifications({
      assignment,
      sender: currentUser,
      scope,
      targetStudentIds,
      courses,
      groups,
      submissionsByKey,
      customMessage,
    })
    const created = sendNotifications(entries)
    if (created.length > 0) {
      showToast({
        variant: 'success',
        message: `Reminder sent to ${created.length} ${created.length === 1 ? 'student' : 'students'}`,
      })
    }
    return { sentCount: created.length }
  }

  function handleRemind(row) {
    sendNotifications({
      recipientId: row.studentId,
      senderId: currentUser?.id,
      senderName: currentUser?.name,
      assignmentId: assignment.id,
      assignmentTitle: assignment.title,
      courseCode: assignment.courseCode,
      title:
        row.status === ASSIGNMENT_STATUS.OVERDUE
          ? 'Overdue Assignment Reminder'
          : 'Assignment Reminder',
      message: `Reminder for "${assignment.title}" (due ${formatDueDate(
        assignment.dueDate,
      )}). Please confirm submission once ready.`,
    })
    showToast({
      variant: 'success',
      message: `Reminder sent to ${row.studentName}`,
    })
  }

  function handleRemindAllOverdue() {
    const entries = buildAssignmentReminderNotifications({
      assignment,
      sender: currentUser,
      scope: 'overdue',
      courses,
      groups,
      submissionsByKey,
    })
    if (entries.length === 0) return

    const created = sendNotifications(entries)
    showToast({
      variant: 'success',
      message: `Reminder sent to ${created.length} overdue ${
        created.length === 1 ? 'student' : 'students'
      }`,
    })
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-text-ash">
          <Link
            to={ROUTES.ADMIN_ASSIGNMENTS}
            className="font-medium hover:text-brand-pine"
          >
            Assignments
          </Link>
          <span>/</span>
          <span className="je-code font-medium text-text-ink">
            {assignment.courseCode}
          </span>
        </div>

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="je-heading-editorial text-2xl leading-tight sm:text-3xl">
              {assignment.title}
            </h1>
            <p className="mt-1 text-sm text-text-umber">
              Due {formatDueDate(assignment.dueDate)} · Assigned to{' '}
              {assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
                ? `All ${assignment.assignedCount} Students`
                : `${assignment.assignedCount} Selected ${
                    assignment.assignedCount === 1 ? 'Student' : 'Students'
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setReminderOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:border-brand-pine/50 hover:text-brand-pine"
            >
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              Send Reminder
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                exportTrackingCsv(assignment, allRows)
                showToast({
                  variant: 'success',
                  message: `Exported ${assignment.courseCode}_submissions.csv`,
                })
              }}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </header>
      </div>

      {/* Horizontal Summary Health Strip */}
      <section className="je-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3.5">
          <ProgressRing
            percentage={assignment.completionPercentage}
            size={60}
            strokeWidth={6}
            color={
              assignment.completionPercentage === 100
                ? 'var(--color-status-submitted-dot)'
                : assignment.overdueCount > 0
                  ? 'var(--color-accent-terracotta)'
                  : 'var(--color-brand-pine)'
            }
          />
          <div>
            <p className="text-xs font-semibold text-text-ink">
              Class Completion
            </p>
            <p className="font-tabular text-xs text-text-umber">
              {assignment.submissionType === 'group'
                ? `${assignment.submissionUnitSubmitted}/${assignment.submissionUnitTotal} units (${assignment.groupCount} ${assignment.groupCount === 1 ? 'group' : 'groups'} · ${assignment.ungroupedCount} ungrouped)`
                : `${assignment.submittedCount} of ${assignment.assignedCount} submitted`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-text-umber">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-status-submitted-dot" />
            <span className="font-tabular font-semibold text-text-ink">
              {assignment.submittedCount}
            </span>{' '}
            Submitted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-status-pending-dot" />
            <span className="font-tabular font-semibold text-text-ink">
              {assignment.pendingCount}
            </span>{' '}
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-status-overdue-dot" />
            <span className="font-tabular font-semibold text-text-ink">
              {assignment.overdueCount}
            </span>{' '}
            Overdue
          </span>
        </div>

        <DriveLinkPill assignment={assignment} />
      </section>

      {/* Empty Submissions Notice (still displays assigned roster below) */}
      {assignment.submittedCount === 0 && (
        <AdminEmptyState
          variant="no-submissions"
          action={
            <button
              type="button"
              onClick={() => {
                const pendingRows = allRows.filter(
                  (row) => row.status !== ASSIGNMENT_STATUS.SUBMITTED,
                )
                sendNotifications(
                  pendingRows.map((row) => ({
                    recipientId: row.studentId,
                    senderId: currentUser?.id,
                    senderName: currentUser?.name,
                    assignmentId: assignment.id,
                    assignmentTitle: assignment.title,
                    courseCode: assignment.courseCode,
                    title: 'Assignment Reminder',
                    message: `Reminder for ${assignment.title} (due ${formatDueDate(
                      assignment.dueDate,
                    )}). Please confirm your submission.`,
                  })),
                )
                showToast({
                  variant: 'success',
                  message: `Reminder sent to ${pendingRows.length} assigned ${
                    pendingRows.length === 1 ? 'student' : 'students'
                  }`,
                })
              }}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
            >
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              Send Cohort Reminder
            </button>
          }
        />
      )}

      {/* Tracking Table Controls */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-ash"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search students..."
              aria-label="Search assigned students"
              className="w-full rounded-[8px] border border-border-sand bg-surface-white py-2 pr-8 pl-9 text-sm text-text-ink placeholder:text-text-ash"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-text-ash hover:text-text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterPills.map((pill) => {
                const active = statusFilter === pill.key
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setStatusFilter(pill.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-brand-spruce bg-brand-spruce text-white'
                        : 'border-border-sand bg-surface-white text-text-umber hover:bg-canvas-ivory'
                    }`}
                  >
                    {pill.label}
                    <span
                      className={`font-tabular text-[11px] ${
                        active ? 'text-white/80' : 'text-text-ash'
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                )
              })}
            </div>

            {assignment.overdueCount > 0 && (
              <button
                type="button"
                onClick={handleRemindAllOverdue}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-1.5 text-xs font-semibold text-status-overdue-text transition-opacity hover:opacity-85"
              >
                <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                Remind All Overdue
              </button>
            )}
          </div>
        </div>

        {visibleRows.length === 0 ? (
          <AdminEmptyState
            variant="no-students"
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setStatusFilter('All')
                }}
                className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="je-card hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border-sand bg-canvas-ivory text-[11px] font-semibold tracking-[0.04em] text-text-ash uppercase">
                    <th className="px-5 py-3">Student</th>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-sand">
                  {visibleRows.map((row) => (
                    <tr
                      key={row.studentId}
                      className="transition-colors hover:bg-canvas-ivory/60"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar user={row.student} size="sm" />
                          <span className="je-snow-name font-semibold text-text-ink">
                            {row.studentName}
                          </span>
                          <span className="je-code rounded-[5px] border border-border-sand bg-canvas-ivory px-1.5 py-0.5 text-[10px] text-text-umber">
                            {row.studentId}
                          </span>
                        </div>
                      </td>
                      <td className="font-tabular px-4 py-3.5 text-xs text-text-umber">
                        {row.submittedAt
                          ? formatTimestamp(row.submittedAt)
                          : row.statusNote || '— Not submitted —'}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          status={row.status}
                          suffix={row.isLateSubmission ? '(Late)' : ''}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {row.status === ASSIGNMENT_STATUS.SUBMITTED ? (
                          <button
                            type="button"
                            onClick={() => setActiveReceiptRow(row)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-pine hover:underline"
                          >
                            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                            View Receipt
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRemind(row)}
                            className="inline-flex items-center gap-1.5 rounded-[7px] border border-border-sand bg-surface-white px-3 py-1 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
                          >
                            Remind
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tablet/Mobile Card Rows */}
            <div className="space-y-2.5 md:hidden">
              {visibleRows.map((row) => (
                <div key={row.studentId} className="je-card space-y-2.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar user={row.student} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text-ink">
                          <span className="je-snow-name truncate">
                            {row.studentName}
                          </span>
                        </p>
                        <p className="je-code text-[10px] text-text-ash">
                          {row.studentId}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={row.status}
                      suffix={row.isLateSubmission ? '(Late)' : ''}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border-sand pt-2.5 text-xs">
                    <span className="font-tabular min-w-0 break-words text-text-umber">
                      {row.submittedAt
                        ? formatTimestamp(row.submittedAt)
                        : row.statusNote || '— Not submitted —'}
                    </span>

                    {row.status === ASSIGNMENT_STATUS.SUBMITTED ? (
                      <button
                        type="button"
                        onClick={() => setActiveReceiptRow(row)}
                        className="inline-flex items-center gap-1 font-semibold text-brand-pine"
                      >
                        <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                        Receipt
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRemind(row)}
                        className="rounded-[7px] border border-border-sand px-2.5 py-1 font-semibold text-text-ink"
                      >
                        Remind
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <AssignmentFormDrawer
        isOpen={editOpen}
        mode="edit"
        assignment={assignment}
        students={students}
        submissionsByKey={submissionsByKey}
        onClose={() => setEditOpen(false)}
        onSave={handleSaveEdit}
      />

      <SendReminderModal
        isOpen={reminderOpen}
        assignment={assignment}
        courses={courses}
        groups={groups}
        submissionsByKey={submissionsByKey}
        usersById={usersById}
        onClose={() => setReminderOpen(false)}
        onSend={handleSendReminder}
      />

      <SubmissionReceiptModal
        isOpen={Boolean(activeReceiptRow)}
        onClose={() => setActiveReceiptRow(null)}
        assignment={assignment}
        student={
          activeReceiptRow?.submission?.submittedBy
            ? usersById?.[activeReceiptRow.submission.submittedBy] ??
              activeReceiptRow?.student
            : activeReceiptRow?.student
        }
        submission={activeReceiptRow?.submission}
        group={activeReceiptRow?.group ?? null}
        acknowledgedByName={
          activeReceiptRow?.submission?.submittedBy
            ? usersById?.[activeReceiptRow.submission.submittedBy]?.name ??
              activeReceiptRow.submission.submittedBy
            : null
        }
      />
    </div>
  )
}
