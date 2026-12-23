import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react'
import {
  CourseCard,
  DriveLinkPill,
  ProgressRing,
  StatusBadge,
} from '@/components/common'
import { StudentEmptyState } from '@/components/student'
import { useAssignments, useAuth, useCourses, useGroups } from '@/hooks'
import {
  computeProgressStats,
  formatDueDate,
  getRelativeDeadline,
} from '@/utils/assignmentUtils'
import {
  ASSIGNMENT_STATUS,
  ROUTES,
  getStudentCourseAssignmentsRoute,
  getStudentDetailRoute,
} from '@/utils/constants'

export function StudentOverviewPage() {
  const { currentUser } = useAuth()
  const { getAssignmentsForStudent } = useAssignments()
  const { courses, getCoursesForStudent } = useCourses()
  const { groups } = useGroups()

  const enrolledCourses = useMemo(
    () => getCoursesForStudent(currentUser?.id),
    [getCoursesForStudent, currentUser?.id],
  )

  const studentAssignments = useMemo(
    () => getAssignmentsForStudent(currentUser?.id, groups, courses),
    [getAssignmentsForStudent, currentUser?.id, groups, courses],
  )

  const stats = useMemo(
    () => computeProgressStats(studentAssignments),
    [studentAssignments],
  )

  const overdueItems = useMemo(
    () =>
      studentAssignments
        .filter((item) => item.status === ASSIGNMENT_STATUS.OVERDUE)
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)),
    [studentAssignments],
  )

  const upNextItems = useMemo(() => {
    const actionable = studentAssignments.filter(
      (item) => item.status !== ASSIGNMENT_STATUS.SUBMITTED,
    )
    return actionable.sort((a, b) => {
      // Pin Overdue items first, then chronological due date ascending.
      if (a.status !== b.status) {
        return a.status === ASSIGNMENT_STATUS.OVERDUE ? -1 : 1
      }
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    })
  }, [studentAssignments])

  const recentlyCompleted = useMemo(
    () =>
      studentAssignments
        .filter((item) => item.status === ASSIGNMENT_STATUS.SUBMITTED)
        .sort(
          (a, b) =>
            new Date(b.submission?.submittedAt ?? 0).getTime() -
            new Date(a.submission?.submittedAt ?? 0).getTime(),
        ),
    [studentAssignments],
  )

  const firstName = currentUser?.name?.split(' ')[0] ?? 'Student'
  const nextPending = upNextItems.find(
    (item) => item.status === ASSIGNMENT_STATUS.PENDING,
  )
  const nextDeadlineLabel =
    overdueItems.length > 0
      ? `${overdueItems.length} overdue ${
          overdueItems.length === 1 ? 'assignment needs' : 'assignments need'
        } attention`
      : nextPending
        ? `Next deadline: ${getRelativeDeadline(nextPending.dueDate, nextPending.status)}`
        : 'All assigned coursework submitted'

  return (
    <div className="space-y-6">
      {/* Editorial Greeting Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="je-heading-editorial text-3xl leading-tight sm:text-[32px]">
            Welcome back, <span className="je-snow-name">{firstName}</span>.
          </h1>
          <p className="mt-1 text-sm text-text-umber">
            {currentUser?.subtitle} · {nextDeadlineLabel}
          </p>
        </div>

        <Link
          to={ROUTES.STUDENT_ASSIGNMENTS}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
        >
          View All Assignments
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </header>

      {/* Overdue Alert Banner (shown whenever the student has overdue items) */}
      {overdueItems.length > 0 && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-[12px] border border-status-overdue-border bg-status-overdue-bg px-4 py-3.5 sm:flex-row sm:items-center sm:px-5"
        >
          <div className="flex items-start gap-2.5 text-xs text-status-overdue-text sm:items-center">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" aria-hidden="true" />
            <span>
              <strong>
                {overdueItems.length}{' '}
                {overdueItems.length === 1 ? 'assignment is' : 'assignments are'}{' '}
                overdue:
              </strong>{' '}
              <span className="je-code font-medium">
                {overdueItems[0].courseCode}
              </span>{' '}
              {overdueItems[0].title} (
              {getRelativeDeadline(
                overdueItems[0].dueDate,
                overdueItems[0].status,
              )}
              )
            </span>
          </div>

          <Link
            to={getStudentDetailRoute(overdueItems[0].id)}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-status-overdue-text underline-offset-2 hover:underline"
          >
            Review &amp; Submit
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Enrolled Courses Section */}
      <section className="space-y-3" aria-label="Enrolled Courses">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-text-ink">My Courses</h2>
          <span className="je-code text-[11px] text-text-ash">
            {enrolledCourses.length}{' '}
            {enrolledCourses.length === 1 ? 'enrolled course' : 'enrolled courses'}
          </span>
        </div>

        {enrolledCourses.length === 0 ? (
          <div className="je-card p-5 text-center sm:text-left">
            <p className="text-sm font-semibold text-text-ink">
              No enrolled courses yet
            </p>
            <p className="mt-1 text-xs text-text-umber">
              Once a Professor enrolls you in a course, it will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {enrolledCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                variant="student"
                to={getStudentCourseAssignmentsRoute(course.id)}
              />
            ))}
          </div>
        )}
      </section>

      {studentAssignments.length === 0 ? (
        <StudentEmptyState mode="empty" />
      ) : (
        <>
          {/* Progress Ring + 3 KPI Tiles */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="je-card flex flex-col justify-between p-6 lg:col-span-8">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-text-ink">
                  Overall Completion Progress
                </h2>
                <span className="je-code text-[11px] text-text-ash">
                  {stats.submitted}/{stats.total} completed
                </span>
              </div>

              <div className="mt-5 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
                <ProgressRing
                  percentage={stats.percentage}
                  size={104}
                  strokeWidth={10}
                  color={
                    stats.overdue > 0
                      ? 'var(--color-accent-terracotta)'
                      : 'var(--color-brand-pine)'
                  }
                  label="Overall assignment completion"
                />

                <div className="w-full flex-1 space-y-3">
                  <div>
                    <p className="text-base font-semibold text-text-ink">
                      {stats.submitted} of {stats.total} assignments submitted
                    </p>
                    <p className="mt-0.5 text-xs text-text-umber">
                      {stats.percentage === 100
                        ? 'Outstanding work — every assigned item is submitted.'
                        : stats.overdue > 0
                          ? 'Prioritize overdue coursework first to get back on track.'
                          : "You're making steady progress on your upcoming deadlines."}
                    </p>
                  </div>

                  {/* Segmented Horizontal Progress Bar (1 segment per assigned item) */}
                  <div
                    className="grid gap-1.5"
                    style={{
                      gridTemplateColumns: `repeat(${Math.max(stats.total, 1)}, minmax(0, 1fr))`,
                    }}
                    aria-hidden="true"
                  >
                    {Array.from({ length: stats.submitted }).map((_, idx) => (
                      <span
                        key={`sub-${idx}`}
                        className="h-2 rounded-full bg-status-submitted-dot"
                      />
                    ))}
                    {Array.from({ length: stats.pending }).map((_, idx) => (
                      <span
                        key={`pen-${idx}`}
                        className="h-2 rounded-full bg-status-pending-dot"
                      />
                    ))}
                    {Array.from({ length: stats.overdue }).map((_, idx) => (
                      <span
                        key={`ovd-${idx}`}
                        className="h-2 rounded-full bg-status-overdue-dot"
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-text-umber">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-status-submitted-dot" />
                      {stats.submitted} Submitted
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-status-pending-dot" />
                      {stats.pending} Pending
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          stats.overdue > 0
                            ? 'bg-status-overdue-dot'
                            : 'bg-text-ash/60'
                        }`}
                      />
                      {stats.overdue} Overdue
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:col-span-4 lg:grid-cols-1">
              <div className="je-card flex flex-col justify-between px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-text-umber sm:text-sm">
                  <span className="h-2 w-2 rounded-full bg-status-submitted-dot" />
                  Submitted
                </span>
                <span className="font-tabular mt-1 text-2xl font-bold text-text-ink sm:mt-0 sm:text-3xl">
                  {stats.submitted}
                </span>
              </div>

              <div className="je-card flex flex-col justify-between px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-text-umber sm:text-sm">
                  <span className="h-2 w-2 rounded-full bg-status-pending-dot" />
                  Pending
                </span>
                <span className="font-tabular mt-1 text-2xl font-bold text-text-ink sm:mt-0 sm:text-3xl">
                  {stats.pending}
                </span>
              </div>

              <div
                className={`flex flex-col justify-between rounded-[12px] border px-4 py-4 sm:flex-row sm:items-center sm:px-5 ${
                  stats.overdue > 0
                    ? 'border-status-overdue-border bg-status-overdue-bg'
                    : 'border-border-sand bg-surface-white'
                }`}
              >
                <span
                  className={`inline-flex items-center gap-2 text-xs font-medium sm:text-sm ${
                    stats.overdue > 0
                      ? 'text-status-overdue-text'
                      : 'text-text-umber'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      stats.overdue > 0
                        ? 'bg-status-overdue-dot'
                        : 'bg-text-ash/60'
                    }`}
                  />
                  Overdue
                </span>
                <span
                  className={`font-tabular mt-1 text-2xl font-bold sm:mt-0 sm:text-3xl ${
                    stats.overdue > 0
                      ? 'text-status-overdue-text'
                      : 'text-text-ink'
                  }`}
                >
                  {stats.overdue}
                </span>
              </div>
            </div>
          </section>

          {/* Up Next Queue + Recently Completed */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-text-ink">
                  Up Next · {overdueItems.length > 0 ? 'Action Needed' : 'Due Soon'}
                </h2>
                <Link
                  to={ROUTES.STUDENT_ASSIGNMENTS}
                  className="text-xs font-medium text-brand-pine hover:underline"
                >
                  See all ({stats.total})
                </Link>
              </div>

              {upNextItems.length === 0 ? (
                <div className="je-card flex items-center gap-3 p-6 text-sm text-status-submitted-text">
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-status-submitted-dot"
                    aria-hidden="true"
                  />
                  <span>
                    All clear! You have no pending or overdue assignments right now.
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  {upNextItems.map((assignment) => {
                    const isOverdue =
                      assignment.status === ASSIGNMENT_STATUS.OVERDUE
                    return (
                      <div
                        key={assignment.id}
                        className={`flex flex-col justify-between gap-4 rounded-[12px] border bg-surface-white p-5 sm:flex-row sm:items-center ${
                          isOverdue
                            ? 'border-status-overdue-border'
                            : 'border-border-sand'
                        }`}
                      >
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="je-code rounded-[6px] border border-border-sand bg-canvas-ivory px-2 py-0.5 text-[11px] font-medium text-text-ink">
                              {assignment.courseCode}
                            </span>
                            <StatusBadge status={assignment.status} />
                          </div>

                          <div>
                            <h3 className="text-sm font-semibold text-text-ink">
                              {assignment.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-text-umber">
                              <span className="je-snow-name">
                                {assignment.instructorName}
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-xs">
                            <span
                              className={
                                isOverdue
                                  ? 'font-medium text-status-overdue-text'
                                  : 'text-text-umber'
                              }
                            >
                              {isOverdue ? 'Was due' : 'Due'}{' '}
                              {formatDueDate(assignment.dueDate)} (
                              {getRelativeDeadline(
                                assignment.dueDate,
                                assignment.status,
                              )}
                              )
                            </span>
                            <DriveLinkPill assignment={assignment} />
                          </div>
                        </div>

                        <Link
                          to={getStudentDetailRoute(assignment.id)}
                          className={`inline-flex shrink-0 items-center justify-center rounded-[8px] px-4 py-2 text-xs font-semibold transition-colors ${
                            isOverdue
                              ? 'bg-accent-terracotta text-white hover:bg-[#b25632]'
                              : 'border border-border-sand bg-surface-white text-text-ink hover:bg-canvas-ivory'
                          }`}
                        >
                          {isOverdue ? 'Review & Submit' : 'Open Assignment'}
                        </Link>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <aside className="space-y-3 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-text-ink">
                  Recently Completed
                </h2>
                <Link
                  to={ROUTES.STUDENT_ARCHIVE}
                  className="text-xs font-medium text-brand-pine hover:underline"
                >
                  Archive
                </Link>
              </div>

              <div className="je-card divide-y divide-border-sand">
                {recentlyCompleted.length === 0 ? (
                  <p className="p-5 text-xs text-text-ash">
                    No submitted assignments yet.
                  </p>
                ) : (
                  recentlyCompleted.map((item) => (
                    <Link
                      key={item.id}
                      to={getStudentDetailRoute(item.id)}
                      className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-canvas-ivory"
                    >
                      <CheckCircle2
                        className="h-4.5 w-4.5 shrink-0 text-status-submitted-dot"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="je-code text-[11px] font-medium text-text-umber">
                          {item.courseCode}
                        </p>
                        <p className="truncate text-xs font-semibold text-text-ink">
                          {item.title}
                        </p>
                      </div>
                      <StatusBadge status={ASSIGNMENT_STATUS.SUBMITTED} />
                    </Link>
                  ))
                )}
              </div>
            </aside>
          </section>
        </>
      )}
    </div>
  )
}
