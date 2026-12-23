import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Crown,
  Users,
} from 'lucide-react'
import { AdminEmptyState } from '@/components/admin'
import { Avatar, StatusBadge } from '@/components/common'
import { useAssignments, useAuth, useCourses, useGroups } from '@/hooks'
import {
  buildCourseGroupsOverview,
  buildProfessorAssignmentMonitoring,
} from '@/utils/adminUtils'
import { formatDueDateTime, formatTimestamp } from '@/utils/assignmentUtils'
import {
  ASSIGNMENT_STATUS,
  getAdminCourseAssignmentsRoute,
  getAdminMonitoringRoute,
} from '@/utils/constants'

/**
 * Professor Groups Console (read-only monitoring):
 * - Scoped strictly to courses owned by the logged-in Professor.
 * - Shows course groups, leaders, members, ungrouped enrolled students,
 *   associated group assignment acknowledgement statuses, and direct
 *   monitoring links. No unnecessary group-editing permissions.
 */
export function AdminGroupsPage() {
  const { currentUser } = useAuth()
  const { courses, getCoursesForProfessor } = useCourses()
  const { groups } = useGroups()
  const { usersById, submissionsByKey, getAssignmentsForAdmin } = useAssignments()

  const professorCourses = useMemo(
    () => getCoursesForProfessor(currentUser?.id),
    [getCoursesForProfessor, currentUser?.id],
  )

  const [selectedCourseId, setSelectedCourseId] = useState('')

  const activeCourse = useMemo(() => {
    if (professorCourses.length === 0) return null
    const explicit = professorCourses.find((c) => c.id === selectedCourseId)
    if (explicit) return explicit
    // Default to CS-401 when owned so seeded Team Raft Pioneers is immediately visible.
    return (
      professorCourses.find((c) => c.code === 'CS-401') ?? professorCourses[0]
    )
  }, [professorCourses, selectedCourseId])

  const adminAssignments = useMemo(
    () => getAssignmentsForAdmin(currentUser?.id, groups, courses),
    [getAssignmentsForAdmin, currentUser?.id, groups, courses],
  )

  const overview = useMemo(
    () =>
      buildCourseGroupsOverview({
        course: activeCourse,
        groups,
        assignments: adminAssignments,
        submissionsByKey,
        usersById,
      }),
    [activeCourse, groups, adminAssignments, submissionsByKey, usersById],
  )

  const assignmentMonitoring = useMemo(() => {
    const map = {}
    for (const assignment of overview.groupAssignments) {
      map[assignment.id] = buildProfessorAssignmentMonitoring(assignment, {
        groups,
        usersById,
        submissionsByKey,
        courses,
      })
    }
    return map
  }, [overview.groupAssignments, groups, usersById, submissionsByKey, courses])

  return (
    <div className="space-y-6">
      <header>
        <h1 className="je-heading-editorial text-3xl leading-tight sm:text-[32px]">
          Course Groups
        </h1>
        <p className="mt-1 text-sm text-text-umber">
          Monitor student groups, leaders, memberships, and shared group acknowledgements across your courses.
        </p>
      </header>

      {professorCourses.length === 0 ? (
        <AdminEmptyState
          variant="no-assignments"
          title="No courses assigned yet"
          description="Create a course on the Dashboard to start organizing students and monitoring groups."
        />
      ) : (
        <>
          {/* Course Selector */}
          <section aria-label="Select course" className="flex flex-wrap items-center gap-2">
            {professorCourses.map((course) => {
              const isSelected = activeCourse?.id === course.id
              const groupCount = groups.filter((g) => g.courseId === course.id).length
              return (
                <button
                  key={course.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCourseId(course.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'border-brand-spruce bg-brand-spruce text-white'
                      : 'border-border-sand bg-surface-white text-text-umber hover:border-brand-pine/45 hover:text-text-ink'
                  }`}
                >
                  <span className="je-code text-[11px]">{course.code}</span>
                  <span className="hidden sm:inline">{course.title}</span>
                  <span
                    className={`font-tabular rounded-full px-1.5 py-0.5 text-[10px] ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-canvas-ivory text-text-ash'
                    }`}
                  >
                    {groupCount}
                  </span>
                </button>
              )
            })}
          </section>

          {activeCourse && (
            <>
              {/* Course Summary Metrics */}
              <section className="je-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="je-code rounded-[6px] border border-border-sand bg-canvas-ivory px-2 py-0.5 text-[11px] font-medium text-text-ink">
                      {activeCourse.code}
                    </span>
                    <span className="rounded-full border border-brand-sage-border bg-brand-sage-soft px-2 py-0.5 text-[10px] font-semibold text-brand-pine">
                      {activeCourse.term}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold break-words text-text-ink">
                    {activeCourse.title}
                  </h2>
                  <p className="text-xs text-text-umber">
                    <span className="font-tabular font-semibold text-text-ink">
                      {overview.totalGroups}
                    </span>{' '}
                    {overview.totalGroups === 1 ? 'group' : 'groups'} ·{' '}
                    <span className="font-tabular font-semibold text-text-ink">
                      {overview.ungroupedStudents.length}
                    </span>{' '}
                    ungrouped ·{' '}
                    <span className="font-tabular font-semibold text-text-ink">
                      {activeCourse.enrolledStudentIds.length}
                    </span>{' '}
                    enrolled ·{' '}
                    <span className="font-tabular font-semibold text-text-ink">
                      {overview.groupAssignments.length}
                    </span>{' '}
                    group {overview.groupAssignments.length === 1 ? 'assignment' : 'assignments'}
                  </p>
                </div>

                <Link
                  to={getAdminCourseAssignmentsRoute(activeCourse.id)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:border-brand-pine/45 hover:text-brand-pine"
                >
                  Course Assignments
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </section>

              {/* Group Assignments Summary */}
              {overview.groupAssignments.length > 0 && (
                <section aria-label="Group assignments" className="space-y-3">
                  <h2 className="text-base font-semibold text-text-ink">
                    Group Assignments ({overview.groupAssignments.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {overview.groupAssignments.map((assignment) => {
                      const mon = assignmentMonitoring[assignment.id]
                      return (
                        <article
                          key={assignment.id}
                          className="je-card flex min-w-0 flex-col justify-between gap-3 p-4"
                        >
                          <div className="space-y-1.5">
                            <p className="text-sm font-semibold break-words text-text-ink">
                              {assignment.title}
                            </p>
                            <p className="font-tabular text-[11px] text-text-ash">
                              Due {formatDueDateTime(assignment.dueDate)}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                              <span className="font-tabular font-semibold text-text-ink">
                                {mon.submittedCount} / {mon.total} units submitted ({mon.percentage}%)
                              </span>
                              <span className="font-tabular text-[11px] text-text-ash">
                                {mon.groupCount} {mon.groupCount === 1 ? 'group' : 'groups'} · {mon.ungroupedCount} ungrouped
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-linen">
                              <div
                                className={`h-full rounded-full ${
                                  mon.percentage === 100 && mon.total > 0
                                    ? 'bg-status-submitted-dot'
                                    : 'bg-brand-pine'
                                }`}
                                style={{ width: `${mon.percentage}%` }}
                              />
                            </div>
                          </div>

                          <Link
                            to={getAdminMonitoringRoute(assignment.id)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
                          >
                            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Open Monitoring
                          </Link>
                        </article>
                      )
                    })}
                  </div>
                </section>
              )}

              {/* Formed Course Groups */}
              <section aria-label="Course groups" className="space-y-3">
                <h2 className="text-base font-semibold text-text-ink">
                  Groups in {activeCourse.code} ({overview.courseGroups.length})
                </h2>

                {overview.courseGroups.length === 0 ? (
                  <AdminEmptyState
                    variant="no-students"
                    title={`No groups formed in ${activeCourse.code} yet`}
                    description="Students enrolled in this course can create and join groups from their Groups page."
                  />
                ) : (
                  <div className="space-y-4">
                    {overview.courseGroups.map((group) => (
                      <article key={group.id} className="je-card space-y-4 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-sage-border bg-brand-sage-soft text-brand-pine">
                              <Users className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <h3 className="text-base font-semibold break-words text-text-ink">
                                {group.name}
                              </h3>
                              <p className="text-xs text-text-umber">
                                Leader:{' '}
                                <span className="je-snow-name font-semibold text-text-ink">
                                  {group.leaderName}
                                </span>{' '}
                                · {group.members.length}{' '}
                                {group.members.length === 1 ? 'member' : 'members'}
                              </p>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 rounded-full border border-accent-terracotta-border bg-accent-terracotta-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-terracotta-text">
                            <Crown className="h-3 w-3" aria-hidden="true" />
                            <span className="je-snow-name">{group.leaderName}</span>
                          </span>
                        </div>

                        {/* Members */}
                        <ul className="grid grid-cols-1 gap-2 border-t border-border-sand pt-4 sm:grid-cols-2 lg:grid-cols-3">
                          {group.members.map((member) => (
                            <li
                              key={member.id}
                              className="flex min-w-0 items-center gap-2.5 rounded-[8px] border border-border-sand bg-canvas-ivory px-3 py-2"
                            >
                              <Avatar user={member.user} size="sm" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-text-ink">
                                  <span className="je-snow-name truncate">
                                    {member.name}
                                  </span>
                                </p>
                                <p className="je-code text-[10px] text-text-ash">
                                  {member.id}
                                </p>
                              </div>
                              {member.isLeader && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-accent-terracotta-border bg-accent-terracotta-soft px-2 py-0.5 text-[10px] font-semibold text-accent-terracotta-text">
                                  <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                                  Leader
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>

                        {/* Associated Group Assignment Acknowledgements */}
                        {group.assignmentStatuses.length > 0 && (
                          <div className="space-y-2 border-t border-border-sand pt-4">
                            <h4 className="text-xs font-semibold tracking-[0.04em] text-text-ash uppercase">
                              Group Assignment Acknowledgements
                            </h4>
                            {group.assignmentStatuses.map((item) => (
                              <div
                                key={item.assignmentId}
                                className="flex flex-col justify-between gap-2.5 rounded-[8px] border border-border-sand bg-canvas-ivory px-3.5 py-3 sm:flex-row sm:items-center"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-xs font-semibold break-words text-text-ink">
                                      {item.title}
                                    </p>
                                    <StatusBadge
                                      status={item.status}
                                      suffix={item.isLate ? '(Late)' : ''}
                                    />
                                  </div>
                                  {item.status === ASSIGNMENT_STATUS.SUBMITTED &&
                                  item.submission ? (
                                    <p className="inline-flex flex-wrap items-center gap-1 text-[11px] font-medium text-status-submitted-text">
                                      <CheckCircle2
                                        className="h-3 w-3 shrink-0 text-status-submitted-dot"
                                        aria-hidden="true"
                                      />
                                      <span>
                                        Acknowledged by{' '}
                                        <span className="je-snow-name font-semibold">
                                          {item.acknowledgedByName}
                                        </span>{' '}
                                        on{' '}
                                        <span className="font-tabular">
                                          {formatTimestamp(item.submission.submittedAt)}
                                        </span>
                                      </span>
                                    </p>
                                  ) : (
                                    <p className="font-tabular text-[11px] text-text-ash">
                                      Pending leader acknowledgement · Due{' '}
                                      {formatDueDateTime(item.dueDate)}
                                    </p>
                                  )}
                                </div>

                                <Link
                                  to={getAdminMonitoringRoute(item.assignmentId)}
                                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[7px] border border-border-sand bg-surface-white px-3 py-1.5 text-xs font-semibold text-brand-pine transition-colors hover:border-brand-pine/50 hover:bg-canvas-ivory"
                                >
                                  Monitor
                                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                </Link>
                              </div>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Ungrouped Enrolled Students */}
              {overview.ungroupedStudents.length > 0 && (
                <section aria-label="Ungrouped enrolled students" className="space-y-3">
                  <h2 className="text-base font-semibold text-text-ink">
                    Ungrouped Students ({overview.ungroupedStudents.length})
                  </h2>
                  <div className="je-card grid grid-cols-1 gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    {overview.ungroupedStudents.map((student) => (
                      <div
                        key={student.id}
                        className="flex min-w-0 items-center gap-2.5 rounded-[8px] border border-dashed border-accent-terracotta-border bg-accent-terracotta-soft/45 px-3 py-2"
                      >
                        <Avatar user={student.user} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-text-ink">
                            <span className="je-snow-name truncate">
                              {student.name}
                            </span>
                          </p>
                          <p className="je-code text-[10px] text-text-ash">
                            {student.id}
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold text-accent-terracotta-text">
                          Ungrouped
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
