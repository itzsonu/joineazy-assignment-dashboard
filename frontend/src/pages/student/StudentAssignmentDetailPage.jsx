import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Receipt,
  UserRound,
} from 'lucide-react'
import {
  DriveLinkCard,
  ModalShell,
  StatusBadge,
  SubmissionTypeBadge,
} from '@/components/common'
import {
  StudentEmptyState,
  SubmissionFlowModal,
  SubmissionReceiptModal,
} from '@/components/student'
import { useAssignments, useAuth, useCourses, useGroups, useToast } from '@/hooks'
import {
  formatDueDateTime,
  formatTimestamp,
  getRelativeDeadline,
  isDeadlinePast,
  isValidOneDriveUrl,
} from '@/utils/assignmentUtils'
import {
  ASSIGNMENT_STATUS,
  ROUTES,
  SUBMISSION_TYPES,
  getStudentCourseAssignmentsRoute,
} from '@/utils/constants'

export function StudentAssignmentDetailPage() {
  const { assignmentId } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const {
    usersById,
    getAssignmentByIdForStudent,
    getGroupSubmission,
    confirmSubmission,
    confirmGroupSubmission,
  } = useAssignments()
  const { courses } = useCourses()
  const { groups, getMyGroupInCourse } = useGroups()
  const { showToast } = useToast()

  const [flowOpen, setFlowOpen] = useState(false)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [groupConfirmOpen, setGroupConfirmOpen] = useState(false)
  const [isGroupSubmitting, setIsGroupSubmitting] = useState(false)

  const assignment = useMemo(
    () => getAssignmentByIdForStudent(assignmentId, currentUser?.id, groups, courses),
    [getAssignmentByIdForStudent, assignmentId, currentUser?.id, groups, courses],
  )

  if (!assignment) {
    return (
      <div className="space-y-5">
        <Link
          to={ROUTES.STUDENT_ASSIGNMENTS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber transition-colors hover:text-brand-pine"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Assignments
        </Link>
        <StudentEmptyState
          mode="empty"
          title="Assignment not available"
          description="This assignment does not exist or is not assigned to your student account."
        />
      </div>
    )
  }

  const isGroup = assignment.submissionType === SUBMISSION_TYPES.GROUP
  const myGroup = isGroup && assignment.courseId
    ? getMyGroupInCourse(assignment.courseId, currentUser?.id)
    : null
  const groupSubmission =
    isGroup && myGroup
      ? getGroupSubmission(assignment.id, myGroup.id)
      : null
  const isGroupLeader = Boolean(
    isGroup && myGroup && myGroup.leaderId === currentUser?.id,
  )
  const groupLeaderName = groupSubmission
    ? usersById?.[groupSubmission.submittedBy]?.name ?? groupSubmission.submittedBy
    : myGroup
      ? usersById?.[myGroup.leaderId]?.name ?? myGroup.leaderId
      : ''
  const isSubmitted = isGroup
    ? Boolean(groupSubmission)
    : assignment.status === ASSIGNMENT_STATUS.SUBMITTED
  const isOverdue = isGroup
    ? !groupSubmission && isDeadlinePast(assignment.dueDate)
    : assignment.status === ASSIGNMENT_STATUS.OVERDUE
  const badgeStatus = isGroup
    ? groupSubmission
      ? ASSIGNMENT_STATUS.SUBMITTED
      : isOverdue
        ? ASSIGNMENT_STATUS.OVERDUE
        : ASSIGNMENT_STATUS.PENDING
    : assignment.status
  const badgeLate = isGroup
    ? Boolean(groupSubmission?.isLate)
    : assignment.isLateSubmission
  const relativeText = getRelativeDeadline(assignment.dueDate, badgeStatus)

  async function handleConfirmGroupFinal() {
    if (isGroupSubmitting || !myGroup) return
    setIsGroupSubmitting(true)
    await new Promise((resolve) => setTimeout(resolve, 200))
    const result = confirmGroupSubmission({
      assignmentId: assignment.id,
      group: myGroup,
      studentId: currentUser.id,
      courses,
    })
    setIsGroupSubmitting(false)
    if (!result.ok) {
      showToast({
        variant: 'error',
        message: result.error || 'Could not record group acknowledgement.',
      })
      return
    }
    showToast({
      variant: 'success',
      message: `${assignment.courseCode} acknowledged for ${myGroup.name} (${result.submission.submissionId})`,
    })
    setGroupConfirmOpen(false)
  }

  function handleConfirmFinal(payload) {
    const result = confirmSubmission(payload)
    if (result.ok) {
      showToast({
        variant: 'success',
        message: `${assignment.courseCode} submission confirmed (${result.submission.submissionId})`,
      })
    }
    return result
  }

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <Link
        to={ROUTES.STUDENT_ASSIGNMENTS}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber transition-colors hover:text-brand-pine"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Assignments
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Editorial Content Column */}
        <article className="min-w-0 space-y-6 lg:col-span-8">
          <div className="je-card min-w-0 p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="je-code rounded-[6px] border border-border-sand bg-canvas-ivory px-2.5 py-0.5 text-xs font-medium text-text-ink">
                {assignment.courseCode}
              </span>
              <StatusBadge
                status={badgeStatus}
                suffix={badgeLate ? '(Late)' : ''}
              />
              <SubmissionTypeBadge type={assignment.submissionType} />
            </div>

            <h1 className="je-heading-editorial mt-3 break-words text-2xl leading-tight sm:text-3xl">
              {assignment.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-umber">
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="h-3.5 w-3.5 text-text-ash" aria-hidden="true" />
                <span className="je-snow-name">{assignment.instructorName}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 ${
                  isOverdue ? 'font-semibold text-status-overdue-text' : ''
                }`}
              >
                <Calendar className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                Due {formatDueDateTime(assignment.dueDate)}
                {!isSubmitted && relativeText && (
                  <span className="opacity-85">({relativeText})</span>
                )}
              </span>
            </div>

            {/* Locked Submitted Banner (v2.0 §4.3) */}
            {isSubmitted && assignment.submission && (
              <div className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-status-submitted-border bg-status-submitted-bg px-4 py-3 text-xs text-status-submitted-text">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-submitted-dot"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">
                  {isGroup && groupLeaderName ? (
                    <>
                      Acknowledged by{' '}
                      <strong className="je-snow-name font-semibold">
                        {groupLeaderName}
                      </strong>{' '}
                      on{' '}
                      <strong className="font-tabular font-semibold">
                        {formatTimestamp(assignment.submission.submittedAt)}
                      </strong>
                    </>
                  ) : (
                    <>
                      Submitted on{' '}
                      <strong className="font-tabular font-semibold">
                        {formatTimestamp(assignment.submission.submittedAt)}
                      </strong>
                    </>
                  )}{' '}
                  · Your submission is locked and cannot be edited.
                </span>
              </div>
            )}

            {/* Overdue Notice Banner (v2.0 §4.2) */}
            {isOverdue && (
              <div className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-status-overdue-border bg-status-overdue-bg px-4 py-3 text-xs text-status-overdue-text">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  Deadline passed on{' '}
                  <strong className="font-tabular font-semibold">
                    {formatDueDateTime(assignment.dueDate)}
                  </strong>
                  . Confirmations submitted now will be timestamped and flagged as{' '}
                  <strong>Late</strong>.
                </span>
              </div>
            )}

            <div className="mt-6 space-y-3 border-t border-border-sand pt-5">
              <h2 className="text-sm font-semibold text-text-ink">
                Assignment Overview
              </h2>
              <p className="break-words text-sm leading-relaxed text-text-umber">
                {assignment.description}
              </p>
            </div>

            {assignment.rubric?.length > 0 && (
              <div className="mt-6 space-y-2.5 border-t border-border-sand pt-5">
                <h2 className="text-sm font-semibold text-text-ink">
                  Submission Checklist &amp; Rubric
                </h2>
                <ul className="space-y-2">
                  {assignment.rubric.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-text-umber"
                    >
                      <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-sage-soft text-brand-pine">
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 min-w-0 space-y-3 border-t border-border-sand pt-5">
              <h2 className="text-sm font-semibold text-text-ink">
                Reference Materials
              </h2>
              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                {isValidOneDriveUrl(assignment.oneDriveLink) && (
                  <DriveLinkCard
                    label="OneDrive Assignment Resource"
                    url={assignment.oneDriveLink}
                  />
                )}
                {assignment.driveLinks.map((link, index) => (
                  <DriveLinkCard
                    key={link.id ?? `${assignment.id}-${link.label}-${link.url ?? 'demo'}-${index}`}
                    label={link.label}
                    url={link.url}
                    isDemoPlaceholder={link.isDemoPlaceholder}
                    placeholderProvider={link.placeholderProvider}
                  />
                ))}
              </div>
            </div>
          </div>
        </article>

        {/* Right Sticky Action Card */}
        <aside className="min-w-0 lg:col-span-4">
          <div className="je-card space-y-4 p-6 lg:sticky lg:top-[88px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-text-ink">
                Submission Status
              </h2>
              <StatusBadge
                status={badgeStatus}
                suffix={badgeLate ? '(Late)' : ''}
              />
            </div>

            {isSubmitted && assignment.submission ? (
              <div className="space-y-3">
                <div className="rounded-[8px] border border-border-sand bg-canvas-ivory p-3.5 text-xs">
                  <p className="text-text-ash">Receipt ID</p>
                  <p className="je-code mt-0.5 font-semibold text-text-ink">
                    {assignment.submission.submissionId}
                  </p>
                  <p className="font-tabular mt-2 text-[11px] text-text-umber">
                    Confirmed {formatTimestamp(assignment.submission.submittedAt)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled
                  className="flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-[8px] border border-status-submitted-border bg-status-submitted-bg px-4 py-2.5 text-xs font-semibold text-status-submitted-text opacity-85"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Already Submitted ✓
                </button>

                <button
                  type="button"
                  onClick={() => setReceiptOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
                >
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  View Receipt
                </button>
              </div>
            ) : isGroup ? (
              groupSubmission ? (
                <div className="space-y-2.5 rounded-[8px] border border-status-submitted-border bg-status-submitted-bg p-3.5 text-xs text-status-submitted-text">
                  <p className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-status-submitted-dot"
                      aria-hidden="true"
                    />
                    Submitted
                  </p>
                  <p className="leading-relaxed">
                    Acknowledged by{' '}
                    <span className="je-snow-name font-semibold">
                      {groupLeaderName}
                    </span>{' '}
                    on{' '}
                    <span className="font-tabular font-semibold">
                      {formatTimestamp(groupSubmission.submittedAt)}
                    </span>
                    {groupSubmission.isLate ? ' (Late)' : ''}.
                  </p>
                </div>
              ) : !myGroup ? (
                <div className="space-y-2.5 rounded-[8px] border border-accent-terracotta-border bg-accent-terracotta-soft p-3.5 text-xs text-accent-terracotta-text">
                  <p className="leading-relaxed">
                    You are not part of any group. Create or join one to submit this
                    assignment.
                  </p>
                  {assignment.courseId && (
                    <Link
                      to={getStudentCourseAssignmentsRoute(assignment.courseId)}
                      className="inline-flex items-center justify-center rounded-[8px] bg-brand-pine px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
                    >
                      Go to Course Groups
                    </Link>
                  )}
                </div>
              ) : isGroupLeader ? (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-text-umber">
                    Group: <strong className="text-text-ink">{myGroup.name}</strong>.
                    As leader, your acknowledgement locks the submission for all{' '}
                    {myGroup.memberIds.length} members.
                  </p>
                  <button
                    type="button"
                    onClick={() => setGroupConfirmOpen(true)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-[8px] px-4 py-2.5 text-xs font-semibold text-white transition-colors ${
                      isOverdue
                        ? 'bg-accent-terracotta hover:bg-[#b25632]'
                        : 'bg-brand-pine hover:bg-brand-pine-hover'
                    }`}
                  >
                    Yes, I have submitted
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2 rounded-[8px] border border-brand-sage-border bg-brand-sage-soft p-3.5 text-xs text-text-umber">
                  <p className="font-semibold text-brand-pine">
                    Group: {myGroup.name}
                  </p>
                  <p className="leading-relaxed">
                    Pending leader acknowledgement — only{' '}
                    <span className="je-snow-name font-semibold">
                      {groupLeaderName}
                    </span>{' '}
                    can acknowledge for your group.
                  </p>
                </div>
              )
            ) : (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-text-umber">
                  Opening this assignment does not change its status. Use the button
                  below once your work is ready to confirm submission in two steps.
                </p>

                <button
                  type="button"
                  onClick={() => setFlowOpen(true)}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-[8px] px-4 py-2.5 text-xs font-semibold text-white transition-colors ${
                    isOverdue
                      ? 'bg-accent-terracotta hover:bg-[#b25632]'
                      : 'bg-brand-pine hover:bg-brand-pine-hover'
                  }`}
                >
                  Yes, I have submitted
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Submit Bar (v2.0 §4.8) */}
      {!isSubmitted && !isGroup && (
        <div className="fixed right-0 bottom-16 left-0 z-20 border-t border-border-sand bg-surface-white/95 px-4 py-3 backdrop-blur-sm md:hidden">
          <button
            type="button"
            onClick={() => setFlowOpen(true)}
            className={`flex w-full items-center justify-center gap-1.5 rounded-[8px] px-4 py-2.5 text-xs font-semibold text-white transition-colors ${
              isOverdue
                ? 'bg-accent-terracotta hover:bg-[#b25632]'
                : 'bg-brand-pine hover:bg-brand-pine-hover'
            }`}
          >
            Yes, I have submitted
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Two-Step Submission Confirmation Flow */}
      <SubmissionFlowModal
        isOpen={flowOpen}
        assignment={assignment}
        student={currentUser}
        onClose={() => setFlowOpen(false)}
        onConfirmFinal={handleConfirmFinal}
        onViewReceipt={() => setReceiptOpen(true)}
        onReturnDashboard={() => navigate(ROUTES.STUDENT_HOME)}
      />

      {/* Group Leader Acknowledgement Confirmation Modal */}
      <ModalShell
        isOpen={groupConfirmOpen}
        onClose={() => {
          if (!isGroupSubmitting) setGroupConfirmOpen(false)
        }}
        title="Confirm Group Submission"
        subtitle={`${assignment.courseCode} · ${assignment.title}`}
        maxWidthClass="max-w-[440px]"
        disableDismiss={isGroupSubmitting}
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isGroupSubmitting}
              onClick={() => setGroupConfirmOpen(false)}
              className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isGroupSubmitting}
              onClick={handleConfirmGroupFinal}
              className={`inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-semibold text-white disabled:opacity-80 ${
                isOverdue
                  ? 'bg-accent-terracotta hover:bg-[#b25632]'
                  : 'bg-brand-pine hover:bg-brand-pine-hover'
              }`}
            >
              {isGroupSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Confirming...
                </>
              ) : (
                'Confirm for Group'
              )}
            </button>
          </div>
        }
      >
        <p className="text-xs leading-relaxed text-text-umber">
          Confirming will record one shared acknowledgement and timestamp visible to
          all {myGroup?.memberIds.length ?? 0} members of{' '}
          <strong className="font-semibold text-text-ink">{myGroup?.name}</strong>.
        </p>
      </ModalShell>

      {/* Submission Receipt & Optional Note Modal */}
      <SubmissionReceiptModal
        isOpen={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        assignment={assignment}
        student={
          isGroup && assignment.submission?.submittedBy
            ? usersById?.[assignment.submission.submittedBy] ?? currentUser
            : currentUser
        }
        submission={assignment.submission}
        group={myGroup}
        acknowledgedByName={isGroup ? groupLeaderName : null}
      />
    </div>
  )
}
