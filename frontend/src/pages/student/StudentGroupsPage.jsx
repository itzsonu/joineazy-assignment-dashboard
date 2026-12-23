import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Crown,
  Plus,
  Users,
} from 'lucide-react'
import {
  Avatar,
  StatusBadge,
  SubmissionTypeBadge,
} from '@/components/common'
import { CreateGroupModal, StudentEmptyState } from '@/components/student'
import { useAssignments, useAuth, useCourses, useGroups, useToast } from '@/hooks'
import {
  formatDueDateTime,
  formatTimestamp,
  isDeadlinePast,
} from '@/utils/assignmentUtils'
import {
  ASSIGNMENT_STATUS,
  SUBMISSION_TYPES,
  getStudentCourseAssignmentsRoute,
  getStudentDetailRoute,
} from '@/utils/constants'

/**
 * Dedicated Student Groups Page:
 * - Scoped strictly to courses where the student is enrolled.
 * - Uses existing GroupContext (no duplicate service/context).
 * - Preserves duplicate-name and single-group-per-course validation.
 * - Integrates shared group submission acknowledgement state cleanly.
 */
export function StudentGroupsPage() {
  const { currentUser } = useAuth()
  const { courses, getCoursesForStudent } = useCourses()
  const { groups, getGroupsByCourse, getMyGroupInCourse, createGroup, joinGroup } =
    useGroups()
  const { usersById, getAssignmentsForStudent, getGroupSubmission } =
    useAssignments()
  const { showToast } = useToast()

  const enrolledCourses = useMemo(
    () => getCoursesForStudent(currentUser?.id),
    [getCoursesForStudent, currentUser?.id],
  )

  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  const activeCourse = useMemo(() => {
    if (enrolledCourses.length === 0) return null
    const explicit = enrolledCourses.find((c) => c.id === selectedCourseId)
    if (explicit) return explicit
    // Default to CS-401 when enrolled so seeded Team Raft Pioneers is immediately visible.
    return (
      enrolledCourses.find((c) => c.code === 'CS-401') ?? enrolledCourses[0]
    )
  }, [enrolledCourses, selectedCourseId])

  const courseGroups = useMemo(
    () => (activeCourse ? getGroupsByCourse(activeCourse.id) : []),
    [activeCourse, getGroupsByCourse],
  )

  const myGroup = useMemo(
    () =>
      activeCourse
        ? getMyGroupInCourse(activeCourse.id, currentUser?.id)
        : null,
    [activeCourse, getMyGroupInCourse, currentUser?.id],
  )

  const courseGroupAssignments = useMemo(() => {
    if (!activeCourse) return []
    return getAssignmentsForStudent(currentUser?.id, groups, courses)
      .filter(
        (item) =>
          item.submissionType === SUBMISSION_TYPES.GROUP &&
          (item.courseId === activeCourse.id ||
            (!item.courseId && item.courseCode === activeCourse.code)),
      )
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
  }, [activeCourse, getAssignmentsForStudent, currentUser?.id, groups, courses])

  function handleCreateGroup(groupName) {
    if (!activeCourse) return { ok: false, error: 'Select an enrolled course first.' }
    const result = createGroup({
      courseId: activeCourse.id,
      studentId: currentUser.id,
      name: groupName,
    })
    if (result.ok) {
      showToast({
        variant: 'success',
        message: `Created group "${result.group.name}" — you are the group leader.`,
      })
    } else {
      showToast({
        variant: 'error',
        message: result.error || 'Could not create group.',
      })
    }
    return result
  }

  function handleJoinGroup(group) {
    if (!activeCourse) return
    const result = joinGroup({
      courseId: activeCourse.id,
      groupId: group.id,
      studentId: currentUser.id,
    })
    if (result.ok) {
      showToast({
        variant: 'success',
        message: `Joined group "${result.group.name}".`,
      })
    } else {
      showToast({
        variant: 'error',
        message: result.error || 'Could not join group.',
      })
    }
  }

  const myLeaderName = myGroup
    ? usersById?.[myGroup.leaderId]?.name ?? myGroup.leaderId
    : ''
  const amILeader = Boolean(myGroup && myGroup.leaderId === currentUser?.id)

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="je-heading-editorial text-3xl leading-tight sm:text-[32px]">
            Groups
          </h1>
          <p className="mt-1 text-sm text-text-umber">
            Create or join course-specific groups and view shared submission status.
          </p>
        </div>

        {activeCourse && !myGroup && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Group
          </button>
        )}
      </header>

      {enrolledCourses.length === 0 ? (
        <StudentEmptyState
          mode="empty"
          title="No enrolled courses yet"
          description="Once your Professor enrolls you in a course, you can create or join study groups here."
        />
      ) : (
        <>
          {/* Course Selector Pills */}
          <section aria-label="Select enrolled course" className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {enrolledCourses.map((course) => {
                const isSelected = activeCourse?.id === course.id
                const hasGroup = Boolean(
                  getMyGroupInCourse(course.id, currentUser?.id),
                )
                return (
                  <button
                    key={course.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCourseId(course.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-brand-pine bg-brand-pine text-white'
                        : 'border-border-sand bg-surface-white text-text-umber hover:border-brand-pine/45 hover:text-text-ink'
                    }`}
                  >
                    <span className="je-code text-[11px]">{course.code}</span>
                    <span className="hidden sm:inline">{course.title}</span>
                    {hasGroup && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-status-submitted-bg text-status-submitted-text'
                        }`}
                      >
                        In Group
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {activeCourse && (
              <div className="je-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="je-code rounded-[6px] border border-border-sand bg-canvas-ivory px-2 py-0.5 text-[11px] font-medium text-text-ink">
                      {activeCourse.code}
                    </span>
                    <span className="rounded-full border border-brand-sage-border bg-brand-sage-soft px-2 py-0.5 text-[10px] font-semibold text-brand-pine">
                      {activeCourse.term}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold break-words text-text-ink">
                    {activeCourse.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-text-umber">
                    <span className="je-snow-name font-medium text-text-ink">
                      {activeCourse.instructorName}
                    </span>{' '}
                    · {courseGroups.length}{' '}
                    {courseGroups.length === 1 ? 'group' : 'groups'} in course ·{' '}
                    {activeCourse.enrolledStudentIds.length} enrolled
                  </p>
                </div>

                <Link
                  to={getStudentCourseAssignmentsRoute(activeCourse.id)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:border-brand-pine/45 hover:text-brand-pine"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Course Assignments
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>

          {/* Current Student Group Membership Status */}
          {activeCourse && (
            <section aria-label="My Group Status" className="space-y-3">
              <h2 className="text-base font-semibold text-text-ink">
                {myGroup ? 'My Group' : 'Your Group Status'}
              </h2>

              {myGroup ? (
                <article className="je-card space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-sage-border bg-brand-sage-soft text-brand-pine">
                        <Users className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold break-words text-text-ink">
                          {myGroup.name}
                        </h3>
                        <p className="text-xs text-text-umber">
                          {activeCourse.code} · Leader:{' '}
                          <strong className="je-snow-name font-semibold text-text-ink">
                            {myLeaderName}
                          </strong>{' '}
                          · {myGroup.memberIds.length}{' '}
                          {myGroup.memberIds.length === 1 ? 'member' : 'members'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {amILeader ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-accent-terracotta-border bg-accent-terracotta-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-terracotta-text">
                          <Crown className="h-3 w-3" aria-hidden="true" />
                          Group Leader
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-status-submitted-border bg-status-submitted-bg px-2.5 py-0.5 text-[11px] font-semibold text-status-submitted-text">
                          Group Member
                        </span>
                      )}
                    </div>
                  </div>

                  <ul className="grid grid-cols-1 gap-2 border-t border-border-sand pt-4 sm:grid-cols-2 lg:grid-cols-3">
                    {myGroup.memberIds.map((memberId) => {
                      const member = usersById?.[memberId]
                      const isLeader = memberId === myGroup.leaderId
                      const isMe = memberId === currentUser?.id
                      return (
                        <li
                          key={memberId}
                          className="flex min-w-0 items-center gap-2.5 rounded-[8px] border border-border-sand bg-canvas-ivory px-3 py-2"
                        >
                          <Avatar user={member} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-text-ink">
                              <span className="je-snow-name truncate">
                                {member?.name ?? memberId}
                              </span>
                              {isMe ? ' (You)' : ''}
                            </p>
                            <p className="je-code text-[10px] text-text-ash">
                              {memberId}
                            </p>
                          </div>
                          {isLeader && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-accent-terracotta-border bg-accent-terracotta-soft px-2 py-0.5 text-[10px] font-semibold text-accent-terracotta-text">
                              <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                              Leader
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>

                  {/* Group Assignments & Shared Acknowledgement Status */}
                  {courseGroupAssignments.length > 0 && (
                    <div className="space-y-2.5 border-t border-border-sand pt-4">
                      <h4 className="text-xs font-semibold tracking-[0.04em] text-text-ash uppercase">
                        Group Assignments in {activeCourse.code}
                      </h4>
                      <div className="space-y-2">
                        {courseGroupAssignments.map((assignment) => {
                          const groupSub = getGroupSubmission(
                            assignment.id,
                            myGroup.id,
                          )
                          const isOverdue =
                            !groupSub && isDeadlinePast(assignment.dueDate)
                          const status = groupSub
                            ? ASSIGNMENT_STATUS.SUBMITTED
                            : isOverdue
                              ? ASSIGNMENT_STATUS.OVERDUE
                              : ASSIGNMENT_STATUS.PENDING
                          const ackName = groupSub
                            ? usersById?.[groupSub.submittedBy]?.name ??
                              groupSub.submittedBy
                            : myLeaderName

                          return (
                            <div
                              key={assignment.id}
                              className="flex flex-col justify-between gap-3 rounded-[10px] border border-border-sand bg-canvas-ivory p-3.5 sm:flex-row sm:items-center"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <SubmissionTypeBadge type={assignment.submissionType} />
                                  <StatusBadge
                                    status={status}
                                    suffix={groupSub?.isLate ? '(Late)' : ''}
                                  />
                                </div>
                                <p className="text-sm font-semibold break-words text-text-ink">
                                  {assignment.title}
                                </p>
                                <p className="font-tabular text-[11px] text-text-ash">
                                  Due {formatDueDateTime(assignment.dueDate)}
                                </p>
                                {groupSub ? (
                                  <p className="inline-flex flex-wrap items-center gap-1.5 text-xs font-medium text-status-submitted-text">
                                    <CheckCircle2
                                      className="h-3.5 w-3.5 shrink-0 text-status-submitted-dot"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      Acknowledged by{' '}
                                      <span className="je-snow-name font-semibold">
                                        {ackName}
                                      </span>{' '}
                                      on{' '}
                                      <span className="font-tabular">
                                        {formatTimestamp(groupSub.submittedAt)}
                                      </span>
                                    </span>
                                  </p>
                                ) : (
                                  <p className="text-xs text-text-umber">
                                    {amILeader
                                      ? 'Open this assignment to confirm submission for your group.'
                                      : `Pending leader acknowledgement — only ${myLeaderName} can acknowledge.`}
                                  </p>
                                )}
                              </div>

                              <Link
                                to={getStudentDetailRoute(assignment.id)}
                                className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-semibold transition-colors ${
                                  !groupSub && amILeader
                                    ? 'bg-brand-pine text-white hover:bg-brand-pine-hover'
                                    : 'border border-border-sand bg-surface-white text-text-ink hover:border-brand-pine/45 hover:text-brand-pine'
                                }`}
                              >
                                {!groupSub && amILeader ? 'Open & Acknowledge' : 'View Assignment'}
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </article>
              ) : (
                <div className="rounded-[12px] border border-accent-terracotta-border bg-accent-terracotta-soft p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-start gap-2.5 text-sm text-accent-terracotta-text">
                      <AlertCircle
                        className="mt-0.5 h-4.5 w-4.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold">
                          You are not part of any group. Create or join one to submit this assignment.
                        </p>
                        <p className="text-xs opacity-90">
                          Creating a group in {activeCourse.code} makes you its leader. You can also join an existing group below.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCreateOpen(true)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Create Group
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* All Groups in Selected Course */}
          {activeCourse && (
            <section aria-label="Course Groups List" className="space-y-3">
              <div>
                <h2 className="text-base font-semibold text-text-ink">
                  Groups in {activeCourse.code} ({courseGroups.length})
                </h2>
                <p className="text-xs text-text-ash">
                  Each student can belong to one group per course.
                </p>
              </div>

              {courseGroups.length === 0 ? (
                <div className="je-card flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-text-ink">
                      No groups formed in {activeCourse.code} yet
                    </p>
                    <p className="mt-0.5 text-xs text-text-umber">
                      Create the first group to become its leader so classmates can join.
                    </p>
                  </div>
                  {!myGroup && (
                    <button
                      type="button"
                      onClick={() => setCreateOpen(true)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Create First Group
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {courseGroups.map((group) => {
                    const isMyGroup = myGroup?.id === group.id
                    const leader = usersById?.[group.leaderId]
                    return (
                      <article
                        key={group.id}
                        className={`je-card flex min-w-0 flex-col justify-between gap-4 p-5 ${
                          isMyGroup ? 'border-brand-pine/55' : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold break-words text-text-ink">
                                {group.name}
                              </h3>
                              <p className="je-code text-[11px] text-text-ash">
                                {activeCourse.code} · {activeCourse.title}
                              </p>
                            </div>
                            <span className="font-tabular shrink-0 rounded-full border border-border-sand bg-canvas-ivory px-2 py-0.5 text-[10px] font-medium text-text-umber">
                              {group.memberIds.length}{' '}
                              {group.memberIds.length === 1 ? 'member' : 'members'}
                            </span>
                          </div>

                          <p className="inline-flex items-center gap-1 text-xs text-accent-terracotta-text">
                            <Crown className="h-3 w-3 shrink-0" aria-hidden="true" />
                            Leader:{' '}
                            <span className="je-snow-name font-medium">
                              {leader?.name ?? group.leaderId}
                            </span>
                          </p>

                          <div className="text-xs text-text-umber">
                            <span className="text-text-ash">Members: </span>
                            {group.memberIds.map((memberId, idx) => (
                              <span key={memberId}>
                                {idx > 0 ? ', ' : ''}
                                <span className="je-snow-name">
                                  {usersById?.[memberId]?.name ?? memberId}
                                </span>
                                {memberId === currentUser?.id ? ' (You)' : ''}
                              </span>
                            ))}
                          </div>
                        </div>

                        {isMyGroup ? (
                          <div className="inline-flex items-center justify-center rounded-[8px] border border-status-submitted-border bg-status-submitted-bg px-3 py-2 text-xs font-semibold text-status-submitted-text">
                            Your Current Group
                          </div>
                        ) : myGroup ? (
                          <div className="inline-flex items-center justify-center rounded-[8px] border border-border-sand bg-canvas-ivory px-3 py-2 text-xs font-medium text-text-ash">
                            Already in {myGroup.name}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleJoinGroup(group)}
                            className="inline-flex w-full items-center justify-center rounded-[8px] border border-brand-pine bg-surface-white px-3 py-2 text-xs font-semibold text-brand-pine transition-colors hover:bg-brand-sage-soft"
                          >
                            Join Group
                          </button>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}

      <CreateGroupModal
        isOpen={createOpen}
        courseLabel={
          activeCourse ? `${activeCourse.code} · ${activeCourse.title}` : ''
        }
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateGroup}
      />
    </div>
  )
}
