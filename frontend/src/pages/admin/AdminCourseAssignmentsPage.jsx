import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  BellRing,
  Calendar,
  ExternalLink,
  Pencil,
  Plus,
  Users,
} from 'lucide-react'
import { OneDriveIcon } from '@/assets/icons'
import {
  AdminEmptyState,
  CourseAssignmentModal,
  CourseEnrollmentModal,
  SendReminderModal,
  SubmissionMonitoringModal,
} from '@/components/admin'
import {
  DriveLinkCard,
  ModalShell,
  SubmissionTypeBadge,
} from '@/components/common'
import { useAssignments, useAuth, useCourses, useGroups, useNotifications, useToast } from '@/hooks'
import { buildProfessorAssignmentMonitoring } from '@/utils/adminUtils'
import {
  formatDueDateTime,
  isDeadlinePast,
  isValidOneDriveUrl,
} from '@/utils/assignmentUtils'
import {
  buildAssignmentCreatedNotifications,
  buildAssignmentReminderNotifications,
  buildAssignmentUpdatedNotifications,
} from '@/utils/notificationUtils'
import { ASSIGNMENT_TARGETS, ROUTES, SUBMISSION_TYPES } from '@/utils/constants'

function DeadlineStatusBadge({ dueDate }) {
  const overdue = isDeadlinePast(dueDate)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${overdue
        ? 'border-status-overdue-border bg-status-overdue-bg text-status-overdue-text'
        : 'border-status-pending-border bg-status-pending-bg text-status-pending-text'
        }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${overdue ? 'bg-status-overdue-dot' : 'bg-status-pending-dot'
          }`}
      />
      {overdue ? 'Overdue' : 'Upcoming'}
    </span>
  )
}

/**
 * Professor course-specific assignments page:
 * Shows only assignments belonging to the selected course owned by the current Professor.
 */
export function AdminCourseAssignmentsPage() {
  const { courseId } = useParams()
  const { currentUser } = useAuth()
  const { courses, getCourseById, enrollStudent, unenrollStudent } = useCourses()
  const {
    students,
    usersById,
    submissionsByKey,
    getAssignmentsForAdmin,
    createAssignment,
    updateAssignment,
  } = useAssignments()
  const { groups } = useGroups()
  const { sendNotifications } = useNotifications()
  const { showToast } = useToast()

  const [formState, setFormState] = useState({
    open: false,
    mode: 'create',
    assignment: null,
  })
  const [detailAssignmentId, setDetailAssignmentId] = useState(null)
  const [monitorAssignmentId, setMonitorAssignmentId] = useState(null)
  const [reminderAssignmentId, setReminderAssignmentId] = useState(null)
  const [enrollmentOpen, setEnrollmentOpen] = useState(false)

  const course = getCourseById(courseId)
  const isOwner = Boolean(course && course.instructorId === currentUser?.id)

  const courseAssignments = useMemo(() => {
    if (!isOwner || !course) return []
    return getAssignmentsForAdmin(currentUser?.id, groups, courses)
      .filter(
        (item) =>
          item.courseId === course.id ||
          (!item.courseId && item.courseCode === course.code),
      )
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
  }, [isOwner, course, getAssignmentsForAdmin, currentUser?.id, groups, courses])

  const detailAssignment = useMemo(
    () =>
      detailAssignmentId
        ? courseAssignments.find((item) => item.id === detailAssignmentId) ?? null
        : null,
    [courseAssignments, detailAssignmentId],
  )

  const monitoringByAssignmentId = useMemo(() => {
    const map = {}
    for (const item of courseAssignments) {
      map[item.id] = buildProfessorAssignmentMonitoring(item, {
        groups,
        usersById,
        submissionsByKey,
        courses,
      })
    }
    return map
  }, [courseAssignments, groups, usersById, submissionsByKey, courses])

  const monitorAssignment = useMemo(
    () =>
      monitorAssignmentId
        ? courseAssignments.find((item) => item.id === monitorAssignmentId) ?? null
        : null,
    [courseAssignments, monitorAssignmentId],
  )

  const reminderAssignment = useMemo(
    () =>
      reminderAssignmentId
        ? courseAssignments.find((item) => item.id === reminderAssignmentId) ?? null
        : null,
    [courseAssignments, reminderAssignmentId],
  )

  if (!isOwner) {
    return (
      <div className="space-y-5">
        <Link
          to={ROUTES.ADMIN_HOME}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber transition-colors hover:text-brand-pine"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>
        <AdminEmptyState
          variant="no-assignments"
          title="Course unavailable"
          description="This course does not exist or belongs to another Professor."
        />
      </div>
    )
  }

  function handleEnrollStudent(student) {
    const result = enrollStudent({
      courseId: course.id,
      studentId: student.id,
      professorId: currentUser.id,
    })
    if (result.ok) {
      showToast({
        variant: 'success',
        message: `${student.name} enrolled in ${course.code}`,
      })
    } else {
      showToast({
        variant: 'error',
        message: result.error || 'Could not enroll student.',
      })
    }
  }

  function handleUnenrollStudent(student) {
    const result = unenrollStudent({
      courseId: course.id,
      studentId: student.id,
      professorId: currentUser.id,
    })
    if (result.ok) {
      const transfers = result.groupChanges?.transferredLeaders ?? []
      const removedGroups = result.groupChanges?.removedGroupIds ?? []
      let suffix = ''
      if (transfers.length > 0) {
        const nextLeaderName =
          usersById?.[transfers[0].newLeaderId]?.name ?? transfers[0].newLeaderId
        suffix = ` · ${transfers[0].groupName} leadership transferred to ${nextLeaderName}`
      } else if (removedGroups.length > 0) {
        suffix = ' · empty group removed'
      }
      showToast({
        variant: 'success',
        message: `${student.name} removed from ${course.code}${suffix}`,
      })
    } else {
      showToast({
        variant: 'error',
        message: result.error || 'Could not remove student.',
      })
    }
  }

  function handleSendReminder({ scope, targetStudentIds, customMessage }) {
    if (!reminderAssignment) return { sentCount: 0 }
    const entries = buildAssignmentReminderNotifications({
      assignment: reminderAssignment,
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

  function handleSaveAssignment(payload) {
    if (formState.mode === 'edit' && formState.assignment) {
      const previousAssignment = formState.assignment
      const result = updateAssignment({
        assignmentId: previousAssignment.id,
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
              ? `Updated "${result.assignment.title}" and notified ${updateEntries.length} ${updateEntries.length === 1 ? 'student' : 'students'}`
              : `Updated "${result.assignment.title}" — existing submissions preserved`,
        })
      }
      return result
    }

    const result = createAssignment({
      adminId: currentUser.id,
      payload,
    })
    if (result.ok) {
      const createdEntries = buildAssignmentCreatedNotifications({
        assignment: result.assignment,
        sender: currentUser,
        courses,
      })
      if (createdEntries.length > 0) sendNotifications(createdEntries)

      showToast({
        variant: 'success',
        message: `Created "${result.assignment.title}" in ${course.code}`,
      })
    }
    return result
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to={ROUTES.ADMIN_HOME}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber transition-colors hover:text-brand-pine"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="je-code rounded-[6px] border border-border-sand bg-surface-white px-2 py-0.5 text-xs font-medium text-text-ink">
                {course.code}
              </span>
              <span className="rounded-full border border-brand-sage-border bg-brand-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-pine">
                {course.term}
              </span>
            </div>
            <h1 className="je-heading-editorial mt-2 text-2xl leading-tight sm:text-3xl">
              {course.title}
            </h1>
            <p className="mt-1 text-sm text-text-umber">
              {course.enrolledStudentIds.length} enrolled{' '}
              {course.enrolledStudentIds.length === 1 ? 'student' : 'students'} ·{' '}
              {courseAssignments.length}{' '}
              {courseAssignments.length === 1 ? 'assignment' : 'assignments'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEnrollmentOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2.5 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              Manage Students
            </button>
            <button
              type="button"
              onClick={() =>
                setFormState({ open: true, mode: 'create', assignment: null })
              }
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Assignment
            </button>
          </div>
        </header>
      </div>

      {courseAssignments.length === 0 ? (
        <AdminEmptyState
          variant="no-assignments"
          title="No assignments in this course yet"
          description="Create your first assignment with a deadline, OneDrive link, and submission type."
          action={
            <button
              type="button"
              onClick={() =>
                setFormState({ open: true, mode: 'create', assignment: null })
              }
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Assignment
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {courseAssignments.map((assignment) => {
            const hasOneDrive = isValidOneDriveUrl(assignment.oneDriveLink)
            const monitoring = monitoringByAssignmentId[assignment.id]
            const isGroup = assignment.submissionType === SUBMISSION_TYPES.GROUP
            const hasOverduePending =
              isDeadlinePast(assignment.dueDate) && monitoring.pendingCount > 0
            const unitLabel = isGroup
              ? monitoring.total === 1
                ? 'unit'
                : 'units'
              : monitoring.total === 1
                ? 'student'
                : 'students'
            return (
              <article
                key={assignment.id}
                className={`je-card flex flex-col gap-4 p-5 transition-colors sm:flex-row sm:items-start sm:justify-between ${hasOverduePending
                  ? 'border-status-overdue-border hover:border-status-overdue-dot/70'
                  : 'hover:border-brand-pine/45'
                  }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SubmissionTypeBadge type={assignment.submissionType} />
                    <DeadlineStatusBadge dueDate={assignment.dueDate} />
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
                        ? 'border-status-neutral-border bg-status-neutral-bg text-status-neutral-text'
                        : 'border-accent-terracotta-border bg-accent-terracotta-soft text-accent-terracotta-text'
                        }`}
                    >
                      {assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
                        ? `All Students (${assignment.assignedCount})`
                        : `Selected Students (${assignment.assignedCount})`}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold break-words text-text-ink">
                    <button
                      type="button"
                      onClick={() => setDetailAssignmentId(assignment.id)}
                      className="text-left break-words transition-colors hover:text-brand-pine"
                    >
                      {assignment.title}
                    </button>
                  </h2>

                  <p className="line-clamp-2 text-xs leading-relaxed break-words text-text-umber">
                    {assignment.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-text-ash">
                    <span
                      className={`font-tabular inline-flex items-center gap-1.5 ${hasOverduePending ? 'font-semibold text-status-overdue-text' : ''
                        }`}
                    >
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Due {formatDueDateTime(assignment.dueDate)}
                    </span>

                    {hasOneDrive && (
                      <a
                        href={assignment.oneDriveLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-border-sand bg-canvas-ivory px-2.5 py-0.5 text-[11px] font-medium text-text-umber hover:border-brand-pine/50 hover:text-brand-pine"
                      >
                        <OneDriveIcon className="h-3.5 w-3.5" />
                        OneDrive
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {/* Inline Submission Monitoring Progress Bar */}
                  <div className="space-y-1.5 border-t border-border-sand pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-text-ink">
                        <span className="font-tabular font-semibold">
                          {monitoring.submittedCount} / {monitoring.total}
                        </span>{' '}
                        {unitLabel} submitted
                      </span>
                      <span className="font-tabular text-[11px] text-text-ash">
                        {isGroup
                          ? `${monitoring.studentTotal} students · ${monitoring.groupCount} ${monitoring.groupCount === 1 ? 'group' : 'groups'} · ${monitoring.ungroupedCount} ungrouped · ${monitoring.percentage}%`
                          : `${monitoring.pendingCount} pending · ${monitoring.percentage}%`}
                      </span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-surface-linen"
                      role="progressbar"
                      aria-valuenow={monitoring.percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${assignment.title} submission progress`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${monitoring.percentage === 100 && monitoring.total > 0
                          ? 'bg-status-submitted-dot'
                          : hasOverduePending
                            ? 'bg-accent-terracotta'
                            : 'bg-brand-pine'
                          }`}
                        style={{ width: `${monitoring.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:flex sm:w-[162px] sm:flex-col">
                  <button
                    type="button"
                    onClick={() => setMonitorAssignmentId(assignment.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
                  >
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Monitor Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => setReminderAssignmentId(assignment.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:border-brand-pine/50 hover:text-brand-pine"
                  >
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                    Send Reminder
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailAssignmentId(assignment.id)}
                    className="rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormState({ open: true, mode: 'edit', assignment })
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-border-sand bg-canvas-ivory px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:border-brand-pine/50 hover:text-brand-pine"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Assignment Details Modal */}
      <ModalShell
        isOpen={Boolean(detailAssignment)}
        onClose={() => setDetailAssignmentId(null)}
        title={detailAssignment?.title ?? 'Assignment Details'}
        subtitle={`${course.code} · ${course.title}`}
        maxWidthClass="max-w-[560px]"
        headerSlot={
          detailAssignment && (
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <SubmissionTypeBadge type={detailAssignment.submissionType} />
              <DeadlineStatusBadge dueDate={detailAssignment.dueDate} />
            </div>
          )
        }
        footer={
          detailAssignment && (
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDetailAssignmentId(null)}
                className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailAssignment
                  setDetailAssignmentId(null)
                  setFormState({ open: true, mode: 'edit', assignment: target })
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Assignment
              </button>
            </div>
          )
        }
      >
        {detailAssignment && (
          <div className="space-y-4">
            <div className="rounded-[8px] border border-border-sand bg-canvas-ivory px-3.5 py-2.5 text-xs text-text-umber">
              <span className="font-semibold text-text-ink">Deadline: </span>
              <span className="font-tabular">
                {formatDueDateTime(detailAssignment.dueDate)}
              </span>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-[0.04em] text-text-ash uppercase">
                Description
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-umber">
                {detailAssignment.description}
              </p>
            </div>

            <div className="space-y-2.5 border-t border-border-sand pt-4">
              <h3 className="text-xs font-semibold tracking-[0.04em] text-text-ash uppercase">
                Reference Links
              </h3>

              {isValidOneDriveUrl(detailAssignment.oneDriveLink) && (
                <DriveLinkCard
                  label="OneDrive Assignment Resource"
                  url={detailAssignment.oneDriveLink}
                />
              )}

              {detailAssignment.driveLinks?.map((link, index) => (
                <DriveLinkCard
                  key={link.id ?? `${detailAssignment.id}-${link.label}-${index}`}
                  label={link.label}
                  url={link.url}
                  isDemoPlaceholder={link.isDemoPlaceholder}
                  placeholderProvider={link.placeholderProvider}
                />
              ))}

              {!isValidOneDriveUrl(detailAssignment.oneDriveLink) &&
                (!detailAssignment.driveLinks ||
                  detailAssignment.driveLinks.length === 0) && (
                  <p className="text-xs text-text-ash">No resource links attached.</p>
                )}
            </div>
          </div>
        )}
      </ModalShell>

      <CourseEnrollmentModal
        isOpen={enrollmentOpen}
        course={course}
        students={students}
        onClose={() => setEnrollmentOpen(false)}
        onEnroll={handleEnrollStudent}
        onUnenroll={handleUnenrollStudent}
      />

      <SubmissionMonitoringModal
        isOpen={Boolean(monitorAssignment)}
        assignment={monitorAssignment}
        monitoring={
          monitorAssignment ? monitoringByAssignmentId[monitorAssignment.id] : null
        }
        courseLabel={`${course.code} · ${course.title}`}
        onClose={() => setMonitorAssignmentId(null)}
      />

      <SendReminderModal
        isOpen={Boolean(reminderAssignment)}
        assignment={reminderAssignment}
        courses={courses}
        groups={groups}
        submissionsByKey={submissionsByKey}
        usersById={usersById}
        onClose={() => setReminderAssignmentId(null)}
        onSend={handleSendReminder}
      />

      <CourseAssignmentModal
        isOpen={formState.open}
        mode={formState.mode}
        course={course}
        assignment={formState.assignment}
        enrolledStudents={students.filter((s) =>
          course.enrolledStudentIds.includes(s.id),
        )}
        onClose={() =>
          setFormState({ open: false, mode: 'create', assignment: null })
        }
        onSave={handleSaveAssignment}
      />
    </div>
  )
}
