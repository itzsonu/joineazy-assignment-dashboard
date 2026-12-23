import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Crown,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  Receipt,
  Users,
} from 'lucide-react'
import { OneDriveIcon } from '@/assets/icons'
import {
  Avatar,
  DriveLinkCard,
  DriveLinkPill,
  ModalShell,
  StatusBadge,
  SubmissionTypeBadge,
} from '@/components/common'
import {
  CreateGroupModal,
  StudentEmptyState,
  SubmissionReceiptModal,
} from '@/components/student'
import { useAssignments, useAuth, useCourses, useGroups, useToast } from '@/hooks'
import {
  formatDueDateTime,
  formatTimestamp,
  isDeadlinePast,
  isValidOneDriveUrl,
} from '@/utils/assignmentUtils'
import {
  ASSIGNMENT_STATUS,
  ROUTES,
  SUBMISSION_TYPES,
} from '@/utils/constants'

/**
 * Student course-specific assignments page:
 * - Strictly restricted to enrolled students (`course.enrolledStudentIds`).
 * - Lists assignments matching courseId + assignedStudentIds.
 * - Individual assignments: "Yes, I have submitted" -> confirm modal -> timestamped lock.
 * - Group assignments: displays type clearly and blocks individual acknowledgement.
 */
export function StudentCourseAssignmentsPage() {
  const { courseId } = useParams()
  const { currentUser } = useAuth()
  const { courses, getCourseById } = useCourses()
  const {
    usersById,
    getAssignmentsForStudent,
    getGroupSubmission,
    confirmSubmission,
    confirmGroupSubmission,
  } = useAssignments()
  const { groups, getGroupsByCourse, getMyGroupInCourse, createGroup, joinGroup } =
    useGroups()
  const { showToast } = useToast()

  const [detailId, setDetailId] = useState(null)
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [receiptTarget, setReceiptTarget] = useState(null)
  const [createGroupOpen, setCreateGroupOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const course = getCourseById(courseId)
  const isEnrolled = Boolean(
    course && course.enrolledStudentIds.includes(currentUser?.id),
  )

  const courseGroups = useMemo(
    () => (isEnrolled && course ? getGroupsByCourse(course.id) : []),
    [isEnrolled, course, getGroupsByCourse],
  )

  const myGroup = useMemo(
    () =>
      isEnrolled && course
        ? getMyGroupInCourse(course.id, currentUser?.id)
        : null,
    [isEnrolled, course, getMyGroupInCourse, currentUser?.id],
  )

  const courseAssignments = useMemo(() => {
    if (!isEnrolled || !course) return []
    return getAssignmentsForStudent(currentUser?.id, groups, courses)
      .filter(
        (item) =>
          item.courseId === course.id ||
          (!item.courseId && item.courseCode === course.code),
      )
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
  }, [isEnrolled, course, getAssignmentsForStudent, currentUser?.id, groups, courses])

  const detailAssignment = useMemo(
    () =>
      detailId
        ? courseAssignments.find((item) => item.id === detailId) ?? null
        : null,
    [courseAssignments, detailId],
  )

  if (!isEnrolled) {
    return (
      <div className="space-y-5">
        <Link
          to={ROUTES.STUDENT_HOME}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber transition-colors hover:text-brand-pine"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>
        <StudentEmptyState
          mode="empty"
          title="Course unavailable"
          description="You are not enrolled in this course, or it does not exist."
        />
      </div>
    )
  }

  const instructorName = usersById?.[course.instructorId]?.name ?? 'Professor'

  function handleCreateGroup(groupName) {
    const result = createGroup({
      courseId: course.id,
      studentId: currentUser.id,
      name: groupName,
    })
    if (result.ok) {
      showToast({
        variant: 'success',
        message: `Created group "${result.group.name}" — you are the group leader.`,
      })
    }
    return result
  }

  function handleJoinGroup(group) {
    const result = joinGroup({
      courseId: course.id,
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

  function scrollToGroupsSection() {
    document
      .getElementById('course-groups')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function handleConfirmAcknowledgement() {
    if (!confirmTarget || isSubmitting) return

    setIsSubmitting(true)
    await new Promise((resolve) => setTimeout(resolve, 200))

    const isGroupTarget = confirmTarget.submissionType === SUBMISSION_TYPES.GROUP
    const result = isGroupTarget
      ? confirmGroupSubmission({
        assignmentId: confirmTarget.id,
        group: myGroup,
        studentId: currentUser.id,
        courses,
      })
      : confirmSubmission({
        assignmentId: confirmTarget.id,
        studentId: currentUser.id,
      })
    setIsSubmitting(false)

    if (!result.ok) {
      showToast({
        variant: 'error',
        message: result.error || 'Could not record submission.',
      })
      return
    }

    showToast({
      variant: 'success',
      message: isGroupTarget
        ? `${confirmTarget.title} acknowledged for ${myGroup?.name} (${result.submission.submissionId})`
        : `${confirmTarget.title} acknowledged (${result.submission.submissionId})`,
    })
    setConfirmTarget(null)
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to={ROUTES.STUDENT_HOME}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber transition-colors hover:text-brand-pine"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <header>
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
            <span className="je-snow-name font-medium text-text-ink">
              {instructorName}
            </span>{' '}
            · {courseAssignments.length}{' '}
            {courseAssignments.length === 1 ? 'assignment' : 'assignments'}
          </p>
        </header>
      </div>

      {/* Course Groups Section */}
      <section
        id="course-groups"
        aria-label="Course Groups"
        className="space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-text-ink">
              {myGroup ? 'My Group' : 'Course Groups'}
            </h2>
            <p className="text-xs text-text-ash">
              {myGroup
                ? 'You belong to a group in this course.'
                : `${courseGroups.length} ${courseGroups.length === 1 ? 'group' : 'groups'
                } available in ${course.code}`}
            </p>
          </div>

          {!myGroup && (
            <button
              type="button"
              onClick={() => setCreateGroupOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Group
            </button>
          )}
        </div>

        {myGroup ? (
          <article className="je-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-sage-border bg-brand-sage-soft text-brand-pine">
                  <Users className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-text-ink">
                    {myGroup.name}
                  </h3>
                  <p className="text-xs text-text-umber">
                    Leader:{' '}
                    <strong className="je-snow-name font-semibold text-text-ink">
                      {usersById?.[myGroup.leaderId]?.name ?? myGroup.leaderId}
                    </strong>{' '}
                    · {myGroup.memberIds.length}{' '}
                    {myGroup.memberIds.length === 1 ? 'member' : 'members'}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full border border-status-submitted-border bg-status-submitted-bg px-2.5 py-0.5 text-[11px] font-semibold text-status-submitted-text">
                In Group
              </span>
            </div>

            <ul className="grid grid-cols-1 gap-2 border-t border-border-sand pt-3 sm:grid-cols-2 lg:grid-cols-3">
              {myGroup.memberIds.map((memberId) => {
                const member = usersById?.[memberId]
                const isLeader = memberId === myGroup.leaderId
                const isMe = memberId === currentUser?.id
                return (
                  <li
                    key={memberId}
                    className="flex items-center gap-2.5 rounded-[8px] border border-border-sand bg-canvas-ivory px-3 py-2"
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
          </article>
        ) : courseGroups.length === 0 ? (
          <div className="je-card flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-text-ink">
                No groups in this course yet
              </p>
              <p className="mt-0.5 text-xs text-text-umber">
                Create the first group to become its leader and invite classmates to
                join.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateGroupOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create First Group
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {courseGroups.map((group) => {
              const leader = usersById?.[group.leaderId]
              return (
                <article
                  key={group.id}
                  className="je-card flex flex-col justify-between gap-3 p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-text-ink">
                        {group.name}
                      </h3>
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
                    <p className="text-[11px] leading-relaxed text-text-ash">
                      Members:{' '}
                      {group.memberIds.map((id, idx) => (
                        <span key={id}>
                          {idx > 0 ? ', ' : ''}
                          <span className="je-snow-name">
                            {usersById?.[id]?.name ?? id}
                          </span>
                        </span>
                      ))}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleJoinGroup(group)}
                    className="inline-flex w-full items-center justify-center rounded-[8px] border border-brand-pine bg-surface-white px-3 py-1.5 text-xs font-semibold text-brand-pine transition-colors hover:bg-brand-sage-soft"
                  >
                    Join Group
                  </button>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {courseAssignments.length === 0 ? (
        <StudentEmptyState
          mode="empty"
          title="No assignments in this course yet"
          description="Your Professor has not published assignments to this course yet."
        />
      ) : (
        <div className="space-y-3">
          {courseAssignments.map((assignment) => {
            const isGroup = assignment.submissionType === SUBMISSION_TYPES.GROUP
            const groupSubmission =
              isGroup && myGroup
                ? getGroupSubmission(assignment.id, myGroup.id)
                : null
            const isLeader = Boolean(
              isGroup && myGroup && myGroup.leaderId === currentUser?.id,
            )
            const isSubmitted = isGroup
              ? Boolean(groupSubmission)
              : assignment.status === ASSIGNMENT_STATUS.SUBMITTED
            const isOverdue = isGroup
              ? !groupSubmission && isDeadlinePast(assignment.dueDate)
              : assignment.status === ASSIGNMENT_STATUS.OVERDUE
            const displayStatus = isGroup
              ? groupSubmission
                ? ASSIGNMENT_STATUS.SUBMITTED
                : isOverdue
                  ? ASSIGNMENT_STATUS.OVERDUE
                  : ASSIGNMENT_STATUS.PENDING
              : assignment.status
            const displayIsLate = isGroup
              ? Boolean(groupSubmission?.isLate)
              : assignment.isLateSubmission
            const ackLeaderName = groupSubmission
              ? usersById?.[groupSubmission.submittedBy]?.name ??
              groupSubmission.submittedBy
              : myGroup
                ? usersById?.[myGroup.leaderId]?.name ?? myGroup.leaderId
                : ''
            const hasOneDrive = isValidOneDriveUrl(assignment.oneDriveLink)

            return (
              <article
                key={assignment.id}
                className={`je-card flex flex-col gap-4 p-5 transition-colors ${isOverdue && !isSubmitted
                  ? 'border-status-overdue-border'
                  : 'hover:border-brand-pine/45'
                  }`}
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <SubmissionTypeBadge type={assignment.submissionType} />
                      <StatusBadge
                        status={displayStatus}
                        suffix={displayIsLate ? '(Late)' : ''}
                      />
                    </div>

                    <h2 className="text-base font-semibold break-words text-text-ink">
                      <button
                        type="button"
                        onClick={() => setDetailId(assignment.id)}
                        className="text-left break-words transition-colors hover:text-brand-pine"
                      >
                        {assignment.title}
                      </button>
                    </h2>

                    <p className="line-clamp-2 text-xs leading-relaxed break-words text-text-umber">
                      {assignment.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      <span
                        className={`font-tabular inline-flex items-center gap-1.5 ${isOverdue && !isSubmitted
                          ? 'font-semibold text-status-overdue-text'
                          : 'text-text-ash'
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

                      {assignment.driveLinks?.length > 0 && (
                        <DriveLinkPill count={assignment.driveLinks.length} />
                      )}
                    </div>

                    {!isGroup && isSubmitted && assignment.submission && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-status-submitted-text">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-status-submitted-dot"
                          aria-hidden="true"
                        />
                        Submitted on{' '}
                        <span className="font-tabular">
                          {formatTimestamp(assignment.submission.submittedAt)}
                        </span>
                      </p>
                    )}

                    {isGroup && groupSubmission && (
                      <p className="inline-flex items-center gap-1.5 rounded-[8px] border border-status-submitted-border bg-status-submitted-bg px-3 py-1.5 text-xs font-medium text-status-submitted-text">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-status-submitted-dot"
                          aria-hidden="true"
                        />
                        <span>
                          Acknowledged by{' '}
                          <span className="je-snow-name font-semibold">
                            {ackLeaderName}
                          </span>{' '}
                          on{' '}
                          <span className="font-tabular">
                            {formatTimestamp(groupSubmission.submittedAt)}
                          </span>
                        </span>
                      </p>
                    )}

                    {isGroup && !groupSubmission && (
                      myGroup ? (
                        <div className="rounded-[8px] border border-brand-sage-border bg-brand-sage-soft px-3 py-2 text-xs text-text-ink">
                          <p className="font-semibold text-brand-pine">
                            Group: {myGroup.name} · Leader:{' '}
                            <span className="je-snow-name">{ackLeaderName}</span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-text-umber">
                            {isLeader
                              ? 'As group leader, click "Yes, I have submitted" once your group finishes.'
                              : (
                                <>
                                  Pending leader acknowledgement — only{' '}
                                  <span className="je-snow-name font-medium">
                                    {ackLeaderName}
                                  </span>{' '}
                                  can acknowledge for {myGroup.name}.
                                </>
                              )}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 rounded-[8px] border border-accent-terracotta-border bg-accent-terracotta-soft px-3 py-2.5 text-xs text-accent-terracotta-text">
                          <p className="flex items-start gap-1.5">
                            <AlertCircle
                              className="mt-0.5 h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              You are not part of any group. Create or join one to
                              submit this assignment.
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-2 pl-5">
                            <button
                              type="button"
                              onClick={() => setCreateGroupOpen(true)}
                              className="rounded-[6px] bg-brand-pine px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-brand-pine-hover"
                            >
                              Create Group
                            </button>
                            <button
                              type="button"
                              onClick={scrollToGroupsSection}
                              className="rounded-[6px] border border-accent-terracotta-border bg-surface-white px-2.5 py-1 text-[11px] font-semibold text-accent-terracotta-text hover:bg-canvas-ivory"
                            >
                              Join Group
                            </button>
                          </div>
                        </div>
                      )
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:flex-wrap lg:w-[172px] lg:flex-col">
                    <button
                      type="button"
                      onClick={() => setDetailId(assignment.id)}
                      className="rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
                    >
                      View Details
                    </button>

                    {isGroup ? (
                      !groupSubmission && isLeader ? (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(assignment)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-semibold text-white transition-colors ${isOverdue
                            ? 'bg-accent-terracotta hover:bg-[#b25632]'
                            : 'bg-brand-pine hover:bg-brand-pine-hover'
                            }`}
                        >
                          Yes, I have submitted
                        </button>
                      ) : null
                    ) : isSubmitted && assignment.submission ? (
                      <button
                        type="button"
                        onClick={() => setReceiptTarget(assignment)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-status-submitted-border bg-status-submitted-bg px-3.5 py-2 text-xs font-semibold text-status-submitted-text transition-colors hover:opacity-90"
                      >
                        <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                        View Receipt
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmTarget(assignment)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-semibold text-white transition-colors ${isOverdue
                          ? 'bg-accent-terracotta hover:bg-[#b25632]'
                          : 'bg-brand-pine hover:bg-brand-pine-hover'
                          }`}
                      >
                        Yes, I have submitted
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Assignment Details Modal */}
      {(() => {
        const dIsGroup = detailAssignment?.submissionType === SUBMISSION_TYPES.GROUP
        const dGroupSub =
          dIsGroup && myGroup && detailAssignment
            ? getGroupSubmission(detailAssignment.id, myGroup.id)
            : null
        const dIsLeader = Boolean(
          dIsGroup && myGroup && myGroup.leaderId === currentUser?.id,
        )
        const dOverdue = detailAssignment
          ? dIsGroup
            ? !dGroupSub && isDeadlinePast(detailAssignment.dueDate)
            : detailAssignment.status === ASSIGNMENT_STATUS.OVERDUE
          : false
        const dStatus = detailAssignment
          ? dIsGroup
            ? dGroupSub
              ? ASSIGNMENT_STATUS.SUBMITTED
              : dOverdue
                ? ASSIGNMENT_STATUS.OVERDUE
                : ASSIGNMENT_STATUS.PENDING
            : detailAssignment.status
          : ASSIGNMENT_STATUS.PENDING
        const dLate = dIsGroup
          ? Boolean(dGroupSub?.isLate)
          : Boolean(detailAssignment?.isLateSubmission)
        const dAckLeader = dGroupSub
          ? usersById?.[dGroupSub.submittedBy]?.name ?? dGroupSub.submittedBy
          : myGroup
            ? usersById?.[myGroup.leaderId]?.name ?? myGroup.leaderId
            : ''
        const dCanAck = Boolean(
          detailAssignment &&
          ((!dIsGroup && detailAssignment.status !== ASSIGNMENT_STATUS.SUBMITTED) ||
            (dIsGroup && !dGroupSub && dIsLeader)),
        )

        return (
          <ModalShell
            isOpen={Boolean(detailAssignment)}
            onClose={() => setDetailId(null)}
            title={detailAssignment?.title ?? 'Assignment Details'}
            subtitle={`${course.code} · ${instructorName}`}
            maxWidthClass="max-w-[560px]"
            headerSlot={
              detailAssignment && (
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <SubmissionTypeBadge type={detailAssignment.submissionType} />
                  <StatusBadge status={dStatus} suffix={dLate ? '(Late)' : ''} />
                </div>
              )
            }
            footer={
              detailAssignment && (
                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDetailId(null)}
                    className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
                  >
                    Close
                  </button>
                  {dCanAck && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = detailAssignment
                        setDetailId(null)
                        setConfirmTarget(target)
                      }}
                      className={`rounded-[8px] px-4 py-2 text-xs font-semibold text-white ${dOverdue
                        ? 'bg-accent-terracotta hover:bg-[#b25632]'
                        : 'bg-brand-pine hover:bg-brand-pine-hover'
                        }`}
                    >
                      Yes, I have submitted
                    </button>
                  )}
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

                {!dIsGroup &&
                  detailAssignment.status === ASSIGNMENT_STATUS.SUBMITTED &&
                  detailAssignment.submission && (
                    <div className="flex items-start gap-2 rounded-[8px] border border-status-submitted-border bg-status-submitted-bg px-3.5 py-2.5 text-xs text-status-submitted-text">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Submitted on{' '}
                        <strong className="font-tabular font-semibold">
                          {formatTimestamp(detailAssignment.submission.submittedAt)}
                        </strong>
                        {detailAssignment.isLateSubmission ? ' (Late)' : ''}.
                      </span>
                    </div>
                  )}

                {dIsGroup && dGroupSub && (
                  <div className="flex items-start gap-2 rounded-[8px] border border-status-submitted-border bg-status-submitted-bg px-3.5 py-2.5 text-xs text-status-submitted-text">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-submitted-dot"
                      aria-hidden="true"
                    />
                    <span>
                      Acknowledged by{' '}
                      <span className="je-snow-name font-semibold">
                        {dAckLeader}
                      </span>{' '}
                      on{' '}
                      <strong className="font-tabular font-semibold">
                        {formatTimestamp(dGroupSub.submittedAt)}
                      </strong>
                      {dGroupSub.isLate ? ' (Late)' : ''}.
                    </span>
                  </div>
                )}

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
                    Reference Resources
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
        )
      })()}

      {/* Submission Acknowledgement Confirmation Modal (Individual & Group Leader) */}
      {(() => {
        const isGroupConfirm =
          confirmTarget?.submissionType === SUBMISSION_TYPES.GROUP
        const isLateConfirm = confirmTarget
          ? isGroupConfirm
            ? isDeadlinePast(confirmTarget.dueDate)
            : confirmTarget.status === ASSIGNMENT_STATUS.OVERDUE
          : false

        return (
          <ModalShell
            isOpen={Boolean(confirmTarget)}
            onClose={() => {
              if (!isSubmitting) setConfirmTarget(null)
            }}
            title={
              isGroupConfirm
                ? 'Confirm Group Submission'
                : 'Confirm Submission Acknowledgement'
            }
            subtitle={
              confirmTarget ? `${course.code} · ${confirmTarget.title}` : ''
            }
            maxWidthClass="max-w-[440px]"
            disableDismiss={isSubmitting}
            footer={
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setConfirmTarget(null)}
                  className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmAcknowledgement}
                  className={`inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-80 ${isLateConfirm
                    ? 'bg-accent-terracotta hover:bg-[#b25632]'
                    : 'bg-brand-pine hover:bg-brand-pine-hover'
                    }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Confirming...
                    </>
                  ) : isGroupConfirm ? (
                    'Confirm for Group'
                  ) : (
                    'Confirm Submission'
                  )}
                </button>
              </div>
            }
          >
            <div className="space-y-3 text-xs leading-relaxed text-text-umber">
              <p>
                {isGroupConfirm ? (
                  <>
                    As leader of{' '}
                    <strong className="font-semibold text-text-ink">
                      {myGroup?.name}
                    </strong>
                    , confirming will record one shared acknowledgement and timestamp
                    visible to all {myGroup?.memberIds.length} group members. This
                    cannot be undone.
                  </>
                ) : (
                  <>
                    Are you sure you want to record your submission for{' '}
                    <strong className="font-semibold text-text-ink">
                      {confirmTarget?.title}
                    </strong>
                    ? Your acknowledgement and exact timestamp will be locked and cannot
                    be undone.
                  </>
                )}
              </p>
              {isLateConfirm && (
                <div className="flex items-start gap-2 rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-2 text-status-overdue-text">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    The deadline ({formatDueDateTime(confirmTarget.dueDate)}) has
                    passed. This submission will be recorded as <strong>Late</strong>.
                  </span>
                </div>
              )}
            </div>
          </ModalShell>
        )
      })()}

      <CreateGroupModal
        isOpen={createGroupOpen}
        courseLabel={`${course.code} · ${course.title}`}
        onClose={() => setCreateGroupOpen(false)}
        onCreate={handleCreateGroup}
      />

      <SubmissionReceiptModal
        isOpen={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        assignment={receiptTarget}
        student={currentUser}
        submission={receiptTarget?.submission}
      />
    </div>
  )
}
