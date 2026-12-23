import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BellRing, Plus } from 'lucide-react'
import {
  AdminEmptyState,
  AssignmentFormDrawer,
  CourseFormModal,
} from '@/components/admin'
import { Avatar, CourseCard, StatusBadge } from '@/components/common'
import {
  useAssignments,
  useAuth,
  useCourses,
  useGroups,
  useNotifications,
  useToast,
} from '@/hooks'
import { computeAdminDashboardStats } from '@/utils/adminUtils'
import { buildAssignmentCreatedNotifications } from '@/utils/notificationUtils'
import {
  ASSIGNMENT_STATUS,
  ASSIGNMENT_TARGETS,
  ROUTES,
  getAdminCourseAssignmentsRoute,
  getAdminMonitoringRoute,
} from '@/utils/constants'

function ClassProgressDonut({ submitted, pending, overdue, percentage }) {
  const total = submitted + pending + overdue
  const size = 148
  const strokeWidth = 18
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  const segments =
    total > 0
      ? [
          { key: 'submitted', value: submitted, color: 'var(--color-status-submitted-dot)' },
          { key: 'pending', value: pending, color: 'var(--color-status-pending-dot)' },
          { key: 'overdue', value: overdue, color: 'var(--color-status-overdue-dot)' },
        ]
      : []

  let accumulated = 0

  return (
    <div
      className="relative mx-auto inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Class completion ${percentage} percent: ${submitted} submitted, ${pending} pending, ${overdue} overdue`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-surface-linen)"
          strokeWidth={strokeWidth}
        />
        {segments.map((segment) => {
          if (segment.value <= 0) return null
          const fraction = segment.value / total
          const dashLength = fraction * circumference
          const dashOffset = -accumulated * circumference
          accumulated += fraction
          return (
            <circle
              key={segment.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dashLength} ${circumference}`}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          )
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-tabular text-2xl font-bold text-text-ink">
          {percentage}%
        </span>
        <span className="text-[11px] text-text-ash">completed</span>
      </div>
    </div>
  )
}

function getBarColorClass(assignment) {
  if (assignment.completionPercentage === 100) return 'bg-status-submitted-dot'
  if (assignment.overdueCount > 0) return 'bg-accent-terracotta'
  if (assignment.completionPercentage < 50) return 'bg-status-pending-dot'
  return 'bg-brand-pine'
}

export function AdminDashboardPage() {
  const { currentUser } = useAuth()
  const {
    students,
    submissionsByKey,
    usersById,
    getAssignmentsForAdmin,
    createAssignment,
  } = useAssignments()
  const { courses, getCoursesForProfessor, createCourse } = useCourses()
  const { groups } = useGroups()
  const { sendNotifications } = useNotifications()
  const { showToast } = useToast()

  const [createOpen, setCreateOpen] = useState(false)
  const [courseModalOpen, setCourseModalOpen] = useState(false)

  const professorCourses = useMemo(
    () => getCoursesForProfessor(currentUser?.id),
    [getCoursesForProfessor, currentUser?.id],
  )

  // Strictly scoped to the logged-in admin's own created assignments.
  const adminAssignments = useMemo(
    () => getAssignmentsForAdmin(currentUser?.id, groups, courses),
    [getAssignmentsForAdmin, currentUser?.id, groups, courses],
  )

  const stats = useMemo(
    () =>
      computeAdminDashboardStats(
        adminAssignments,
        submissionsByKey,
        usersById,
        Date.now(),
        groups,
        courses,
      ),
    [adminAssignments, submissionsByKey, usersById, groups, courses],
  )

  const sortedForChart = useMemo(
    () =>
      [...adminAssignments].sort(
        (a, b) => b.completionPercentage - a.completionPercentage,
      ),
    [adminAssignments],
  )

  function handleCreate(payload) {
    const code = String(payload.courseCode ?? '').trim().toUpperCase()
    const matchedCourse = professorCourses.find((c) => c.code === code)
    const result = createAssignment({
      adminId: currentUser.id,
      payload: matchedCourse ? { ...payload, courseId: matchedCourse.id } : payload,
    })
    if (result.ok) {
      const notifEntries = buildAssignmentCreatedNotifications({
        assignment: result.assignment,
        sender: currentUser,
        courses,
      })
      if (notifEntries.length > 0) sendNotifications(notifEntries)

      const count = result.assignment.assignedStudentIds.length
      const audience =
        result.assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
          ? `all ${count} students`
          : `${count} selected ${count === 1 ? 'student' : 'students'}`
      showToast({
        variant: 'success',
        message: `Published ${result.assignment.courseCode} to ${audience}`,
      })
    }
    return result
  }

  function handleCreateCourse(payload) {
    const result = createCourse({
      professorId: currentUser?.id,
      ...payload,
    })
    if (result.ok) {
      showToast({
        variant: 'success',
        message: `Created course ${result.course.code} — ${result.course.title}`,
      })
    }
    return result
  }

  function handleRemind(item) {
    sendNotifications({
      recipientId: item.studentId,
      senderId: currentUser?.id,
      senderName: currentUser?.name,
      assignmentId: item.assignmentId,
      assignmentTitle: item.assignmentTitle,
      courseCode: item.courseCode,
      title: 'Overdue Assignment Reminder',
      message: `${item.assignmentTitle} is ${item.daysOverdue} ${
        item.daysOverdue === 1 ? 'day' : 'days'
      } overdue. Please review and confirm your submission.`,
    })
    showToast({
      variant: 'success',
      message: `Reminder sent to ${item.studentName} for ${item.courseCode}`,
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="je-heading-editorial text-3xl leading-tight sm:text-[32px]">
            Faculty Overview
          </h1>
          <p className="mt-1 text-sm text-text-umber">
            <span className="je-snow-name font-medium text-text-ink">
              {currentUser?.name}
            </span>{' '}
            · Fall 2026 · Showing only assignments you created
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Assignment
        </button>
      </header>

      {/* 4 KPI Cards (always dynamically calculated) */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="je-card p-5">
          <p className="text-xs font-medium text-text-umber">My Assignments</p>
          <p className="font-tabular mt-2 text-3xl font-bold text-text-ink">
            {stats.totalAssignments}
          </p>
          <p className="mt-1.5 text-[11px] text-text-ash">
            {stats.totalSlots} total student slots
          </p>
        </div>

        <div className="je-card p-5">
          <p className="text-xs font-medium text-text-umber">Class Completion</p>
          <p className="font-tabular mt-2 text-3xl font-bold text-text-ink">
            {stats.completionPercentage}%
          </p>
          <p className="mt-1.5 text-[11px] text-text-ash">
            {stats.submitted} of {stats.totalSlots} submitted
          </p>
        </div>

        <div className="je-card p-5">
          <p className="text-xs font-medium text-text-umber">Assigned Students</p>
          <p className="font-tabular mt-2 text-3xl font-bold text-text-ink">
            {stats.totalAssignedStudents}
          </p>
          <p className="mt-1.5 text-[11px] text-text-ash">
            {stats.pending} pending · {stats.submitted} submitted
          </p>
        </div>

        <div
          className={`rounded-[12px] border p-5 ${
            stats.overdue > 0
              ? 'border-status-overdue-border bg-status-overdue-bg'
              : 'border-border-sand bg-surface-white'
          }`}
        >
          <p
            className={`text-xs font-medium ${
              stats.overdue > 0 ? 'text-status-overdue-text' : 'text-text-umber'
            }`}
          >
            Overdue Submissions
          </p>
          <p
            className={`font-tabular mt-2 text-3xl font-bold ${
              stats.overdue > 0 ? 'text-status-overdue-text' : 'text-text-ink'
            }`}
          >
            {stats.overdue}
          </p>
          <div className="mt-1.5">
            {stats.overdue > 0 ? (
              <span className="inline-flex rounded-full border border-status-overdue-border bg-surface-white px-2 py-0.5 text-[10px] font-semibold text-status-overdue-text">
                Needs follow-up
              </span>
            ) : (
              <span className="text-[11px] text-status-submitted-text">
                All caught up
              </span>
            )}
          </div>
        </div>
      </section>

      {/* My Courses Section */}
      <section className="space-y-3" aria-label="My Courses">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-text-ink">My Courses</h2>
            <p className="text-xs text-text-ash">
              {professorCourses.length}{' '}
              {professorCourses.length === 1 ? 'course' : 'courses'} assigned to your
              account
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCourseModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3 py-1.5 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Course
          </button>
        </div>

        {professorCourses.length === 0 ? (
          <div className="je-card flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-text-ink">No courses yet</p>
              <p className="mt-0.5 text-xs text-text-umber">
                Create your first course to organize students and coursework.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCourseModalOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] bg-brand-pine px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create First Course
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {professorCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                variant="professor"
                to={getAdminCourseAssignmentsRoute(course.id)}
              />
            ))}
          </div>
        )}
      </section>

      {adminAssignments.length === 0 ? (
        <AdminEmptyState
          variant="no-assignments"
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create First Assignment
            </button>
          }
        />
      ) : (
        <>
          {/* Analytics Row: Fixed-Width Horizontal Bars + Multi-Segment Donut */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="je-card p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-text-ink">
                  Completion Rate by Assignment
                </h2>
                <Link
                  to={ROUTES.ADMIN_ASSIGNMENTS}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-pine hover:underline"
                >
                  Manage all
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>

              {/* Color legend clarifying bar semantics (v2.0 §3 errata #10) */}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-text-ash">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-status-submitted-dot" />
                  100%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-brand-pine" />
                  On track
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent-terracotta" />
                  Has overdue
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-status-pending-dot" />
                  &lt; 50%
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {sortedForChart.map((assignment) => (
                  <Link
                    key={assignment.id}
                    to={getAdminMonitoringRoute(assignment.id)}
                    className="group grid items-center gap-3 rounded-[8px] px-1 py-1 transition-colors hover:bg-canvas-ivory sm:grid-cols-[minmax(170px,1.2fr)_minmax(120px,1.5fr)_84px_82px]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="je-code shrink-0 rounded-[5px] border border-border-sand bg-canvas-ivory px-1.5 py-0.5 text-[10px] font-medium text-text-ink">
                        {assignment.courseCode}
                      </span>
                      <span className="truncate text-xs font-medium text-text-ink group-hover:text-brand-pine">
                        {assignment.title}
                      </span>
                    </div>

                    {/* Strictly uniform track width — badge sits in its own trailing column */}
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-linen">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${getBarColorClass(
                          assignment,
                        )}`}
                        style={{ width: `${assignment.completionPercentage}%` }}
                      />
                    </div>

                    <div className="font-tabular text-xs font-semibold text-text-ink sm:text-right">
                      {assignment.completionPercentage}%{' '}
                      <span className="font-normal text-text-ash">
                        {assignment.submissionType === 'group'
                          ? `(${assignment.submissionUnitSubmitted}/${assignment.submissionUnitTotal} units)`
                          : `(${assignment.submittedCount}/${assignment.assignedCount})`}
                      </span>
                    </div>

                    <div className="sm:flex sm:justify-end">
                      {assignment.overdueCount > 0 ? (
                        <StatusBadge
                          status={ASSIGNMENT_STATUS.OVERDUE}
                          suffix={`(${assignment.overdueCount})`}
                          className="text-[10px]"
                        />
                      ) : (
                        <span className="hidden text-[11px] text-text-ash sm:inline">
                          —
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="je-card flex flex-col justify-between p-6 lg:col-span-4">
              <h2 className="text-base font-semibold text-text-ink">
                Overall Class Progress
              </h2>

              <div className="my-5">
                <ClassProgressDonut
                  submitted={stats.submitted}
                  pending={stats.pending}
                  overdue={stats.overdue}
                  percentage={stats.completionPercentage}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-border-sand pt-4 text-center text-xs">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-text-ash">
                    <span className="h-1.5 w-1.5 rounded-full bg-status-submitted-dot" />
                    Submitted
                  </span>
                  <p className="font-tabular mt-0.5 text-sm font-bold text-text-ink">
                    {stats.submitted}
                  </p>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-text-ash">
                    <span className="h-1.5 w-1.5 rounded-full bg-status-pending-dot" />
                    Pending
                  </span>
                  <p className="font-tabular mt-0.5 text-sm font-bold text-text-ink">
                    {stats.pending}
                  </p>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-text-ash">
                    <span className="h-1.5 w-1.5 rounded-full bg-status-overdue-dot" />
                    Overdue
                  </span>
                  <p className="font-tabular mt-0.5 text-sm font-bold text-text-ink">
                    {stats.overdue}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Needs Attention · Overdue Follow-ups */}
          <section className="je-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-text-ink">
                Needs Attention · Overdue Follow-ups
              </h2>
              <span className="font-tabular text-xs text-text-ash">
                {stats.overdueFollowUps.length} open{' '}
                {stats.overdueFollowUps.length === 1 ? 'alert' : 'alerts'}
              </span>
            </div>

            {stats.overdueFollowUps.length === 0 ? (
              <p className="mt-4 rounded-[8px] border border-status-submitted-border bg-status-submitted-bg px-4 py-3 text-xs text-status-submitted-text">
                No overdue submissions across your assignments right now.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-border-sand">
                {stats.overdueFollowUps.map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar user={item.student} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text-ink">
                          <span className="je-snow-name truncate">
                            {item.studentName}
                          </span>
                        </p>
                        <p className="truncate text-xs text-text-umber">
                          <span className="je-code mr-1.5 text-[11px] font-medium">
                            {item.courseCode}
                          </span>
                          {item.assignmentTitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:shrink-0">
                      <StatusBadge
                        status={ASSIGNMENT_STATUS.OVERDUE}
                        suffix={`(${item.daysOverdue}d)`}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemind(item)}
                        className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3 py-1.5 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
                      >
                        <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                        Send Reminder
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <AssignmentFormDrawer
        isOpen={createOpen}
        mode="create"
        students={students}
        submissionsByKey={submissionsByKey}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreate}
      />

      <CourseFormModal
        isOpen={courseModalOpen}
        students={students}
        onClose={() => setCourseModalOpen(false)}
        onCreate={handleCreateCourse}
      />
    </div>
  )
}
