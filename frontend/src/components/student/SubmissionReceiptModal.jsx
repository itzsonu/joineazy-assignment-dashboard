import { CheckCircle2, Printer } from 'lucide-react'
import { Avatar, ModalShell, StatusBadge } from '@/components/common'
import { formatTimestamp } from '@/utils/assignmentUtils'
import { ASSIGNMENT_STATUS } from '@/utils/constants'

/**
 * Canonical Submission Receipt & Student Note Modal (v2.0 §4.4).
 * Reusable by both Student Portal (Phase 4) and Admin Monitoring (Phase 5).
 */
export function SubmissionReceiptModal({
  isOpen,
  onClose,
  assignment,
  student,
  submission,
  group = null,
  acknowledgedByName = null,
}) {
  if (!assignment || !submission) return null
  const isGroupSubmission = Boolean(submission.groupId)

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Submission Receipt"
      subtitle="Immutable confirmation record stored in Joineazy."
      maxWidthClass="max-w-[520px]"
      panelClassName="je-print-receipt"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
          >
            Close
          </button>
        </div>
      }
      headerSlot={
        <div className="mb-2.5 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-status-submitted-border bg-status-submitted-bg">
            <CheckCircle2
              className="h-4 w-4 text-status-submitted-dot"
              aria-hidden="true"
            />
          </span>
          <StatusBadge
            status={ASSIGNMENT_STATUS.SUBMITTED}
            suffix={submission.isLate ? '(Late)' : ''}
          />
        </div>
      }
    >
      <div className="space-y-4">
        <dl className="divide-y divide-border-sand rounded-[10px] border border-border-sand bg-surface-white text-xs">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-text-ash">Submission ID</dt>
            <dd className="je-code font-semibold text-text-ink">
              {submission.submissionId}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-4 px-4 py-3">
            <dt className="text-text-ash">Assignment</dt>
            <dd className="text-right font-semibold text-text-ink">
              <span className="je-code mr-1.5 text-[11px] font-medium text-text-umber">
                {assignment.courseCode}
              </span>
              {assignment.title}
            </dd>
          </div>
          {isGroupSubmission ? (
            <>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-text-ash">Group</dt>
                <dd className="font-semibold text-text-ink">
                  {group?.name ?? submission.groupId}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-text-ash">Acknowledged By</dt>
                <dd className="flex items-center gap-2 font-medium text-text-ink">
                  <Avatar user={student} size="sm" />
                  <span className="je-snow-name">
                    {acknowledgedByName ?? student?.name ?? submission.submittedBy}
                  </span>
                  <span className="je-code text-[11px] text-text-ash">
                    ({submission.submittedBy})
                  </span>
                </dd>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-text-ash">Student</dt>
              <dd className="flex items-center gap-2 font-medium text-text-ink">
                <Avatar user={student} size="sm" />
                <span className="je-snow-name">{student?.name ?? submission.studentId}</span>
                <span className="je-code text-[11px] text-text-ash">
                  ({student?.id ?? submission.studentId})
                </span>
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-text-ash">Instructor</dt>
            <dd className="font-medium text-text-ink">
              <span className="je-snow-name">{assignment.instructorName}</span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-text-ash">Submitted At</dt>
            <dd className="font-tabular font-medium text-text-ink">
              {formatTimestamp(submission.submittedAt)}
            </dd>
          </div>
        </dl>

        <div className="rounded-[10px] border border-border-sand bg-canvas-ivory p-4">
          <p className="text-[11px] font-semibold tracking-[0.04em] text-text-ash uppercase">
            Note for Professor
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-text-ink">
            {submission.note ? (
              submission.note
            ) : (
              <span className="text-text-ash italic">No note included.</span>
            )}
          </p>
        </div>
      </div>
    </ModalShell>
  )
}
