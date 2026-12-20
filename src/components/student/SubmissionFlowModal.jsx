import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Receipt,
} from 'lucide-react'
import { ModalShell, StatusBadge } from '@/components/common'
import {
  formatTimestamp,
} from '@/utils/assignmentUtils'
import { ASSIGNMENT_STATUS } from '@/utils/constants'

/**
 * Two-Step Submission Confirmation Flow (v2.0 §4.4 + Phase 4 Step 6):
 * - Step 1: Displays exact question "Have you submitted this assignment?"
 *           with required action button "Yes, I have submitted" (disabled until
 *           both attestation checkboxes are checked) + optional professor note.
 * - Step 2: Final confirmation warning before locking submission timestamp.
 * - Success: Confirms locked status with receipt preview & quick navigation.
 */
export function SubmissionFlowModal({
  isOpen,
  assignment,
  student,
  onClose,
  onConfirmFinal,
  onViewReceipt,
  onReturnDashboard,
}) {
  const [step, setStep] = useState('step1') // 'step1' | 'step2' | 'success'
  const [reviewedMaterials, setReviewedMaterials] = useState(false)
  const [followedRubric, setFollowedRubric] = useState(false)
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [confirmedReceipt, setConfirmedReceipt] = useState(null)

  const isOverdue = assignment?.status === ASSIGNMENT_STATUS.OVERDUE
  const canContinueStep1 = reviewedMaterials && followedRubric

  function handleCloseAndReset() {
    if (isSubmitting) return
    onClose()
    setStep('step1')
    setReviewedMaterials(false)
    setFollowedRubric(false)
    setNote('')
    setSubmitError('')
    setConfirmedReceipt(null)
  }

  async function handleFinalConfirm() {
    if (isSubmitting || !assignment || !student) return
    setIsSubmitting(true)
    setSubmitError('')

    // Brief deliberate feedback delay prevents double-clicks and confirms persistence.
    await new Promise((resolve) => setTimeout(resolve, 350))

    const result = onConfirmFinal({
      assignmentId: assignment.id,
      studentId: student.id,
      note,
    })

    setIsSubmitting(false)

    if (!result.ok) {
      setSubmitError(result.error || 'Could not confirm submission. Please try again.')
      return
    }

    setConfirmedReceipt(result.submission)
    setStep('success')
  }

  const stepperHeader =
    step === 'success' ? null : (
      <div className="mb-3 flex items-center gap-2 text-xs font-medium">
        <span
          className={`inline-flex items-center gap-1.5 ${
            step === 'step2' ? 'text-status-submitted-text' : 'text-brand-pine'
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
              step === 'step2'
                ? 'bg-status-submitted-bg text-status-submitted-text'
                : 'bg-brand-pine text-white'
            }`}
          >
            {step === 'step2' ? <Check className="h-3 w-3" /> : '1'}
          </span>
          Review
        </span>
        <span className="h-px w-8 bg-border-sand" aria-hidden="true" />
        <span
          className={`inline-flex items-center gap-1.5 ${
            step === 'step2' ? 'text-brand-pine' : 'text-text-ash'
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
              step === 'step2'
                ? 'bg-brand-pine text-white'
                : 'border border-border-sand bg-canvas-ivory text-text-ash'
            }`}
          >
            2
          </span>
          Confirm
        </span>
      </div>
    )

  const modalTitle =
    step === 'step1'
      ? 'Have you submitted this assignment?'
      : step === 'step2'
        ? 'Final Confirmation'
        : 'Assignment Submitted!'

  const modalSubtitle =
    step === 'step1'
      ? `${assignment?.courseCode ?? ''} · ${assignment?.title ?? ''}`
      : step === 'step2'
        ? 'Please double-check before locking your submission record.'
        : `${assignment?.instructorName ?? 'Your instructor'} has been notified of your completion.`

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleCloseAndReset}
      title={modalTitle}
      subtitle={modalSubtitle}
      disableDismiss={isSubmitting}
      headerSlot={stepperHeader}
      maxWidthClass="max-w-[500px]"
    >
      {step === 'step1' && (
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-text-umber">
            Confirm that you have completed and uploaded your work externally before
            recording your submission status in Joineazy.
          </p>

          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-[8px] border border-border-sand bg-canvas-ivory p-3 transition-colors hover:border-brand-pine/40">
              <input
                type="checkbox"
                checked={reviewedMaterials}
                onChange={(event) => setReviewedMaterials(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-brand-pine"
              />
              <span className="text-xs leading-relaxed text-text-ink">
                I have reviewed all Google Drive reference materials for{' '}
                <strong className="je-code font-medium">
                  {assignment?.courseCode}
                </strong>
                .
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-[8px] border border-border-sand bg-canvas-ivory p-3 transition-colors hover:border-brand-pine/40">
              <input
                type="checkbox"
                checked={followedRubric}
                onChange={(event) => setFollowedRubric(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-brand-pine"
              />
              <span className="text-xs leading-relaxed text-text-ink">
                My submission follows the assignment instructions and formatting
                rubric.
              </span>
            </label>
          </div>

          <div>
            <label
              htmlFor="submission-note"
              className="mb-1 block text-xs font-medium text-text-ink"
            >
              Add note for professor{' '}
              <span className="font-normal text-text-ash">(optional)</span>
            </label>
            <textarea
              id="submission-note"
              rows={3}
              maxLength={300}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Write a short note or mention key files included..."
              className="w-full resize-none rounded-[8px] border border-border-sand bg-surface-white px-3 py-2 text-xs text-text-ink placeholder:text-text-ash"
            />
            <p className="mt-1 text-right text-[10px] text-text-ash">
              {note.length}/300
            </p>
          </div>

          {!canContinueStep1 && (
            <p className="text-[11px] text-text-ash">
              Check both boxes above to continue.
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-border-sand pt-4">
            <button
              type="button"
              onClick={handleCloseAndReset}
              className="rounded-[8px] px-3.5 py-2 text-xs font-semibold text-text-umber transition-colors hover:bg-canvas-ivory hover:text-text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canContinueStep1}
              onClick={() => setStep('step2')}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover disabled:cursor-not-allowed disabled:bg-brand-pine-muted"
            >
              Yes, I have submitted
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'step2' && (
        <div className="space-y-4">
          <div
            className={`flex items-start gap-2.5 rounded-[8px] border p-3 text-xs ${
              isOverdue
                ? 'border-status-overdue-border bg-status-overdue-bg text-status-overdue-text'
                : 'border-accent-terracotta-border bg-accent-terracotta-soft text-accent-terracotta-text'
            }`}
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isOverdue
                ? `This locks your submission timestamp and records it as Submitted (Late) for ${assignment?.instructorName}.`
                : `This locks your submission timestamp and notifies ${assignment?.instructorName}.`}
            </span>
          </div>

          <div className="space-y-2 rounded-[10px] border border-border-sand bg-canvas-ivory p-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-text-ash">Assignment</span>
              <span className="text-right font-semibold text-text-ink">
                <span className="je-code mr-1.5 text-[11px] font-medium">
                  {assignment?.courseCode}
                </span>
                {assignment?.title}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-text-ash">Student</span>
              <span className="font-medium text-text-ink">
                {student?.name}{' '}
                <span className="je-code text-[11px] text-text-ash">
                  ({student?.id})
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-text-ash">Timestamp</span>
              <span className="font-tabular font-medium text-text-ink">
                {formatTimestamp(new Date().toISOString())}
              </span>
            </div>
            {note.trim() && (
              <div className="border-t border-border-sand pt-2">
                <span className="block text-text-ash">Note for Professor</span>
                <p className="mt-0.5 text-text-ink">{note.trim()}</p>
              </div>
            )}
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-2 text-xs text-status-overdue-text"
            >
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-between gap-2.5 border-t border-border-sand pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setStep('step1')}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory disabled:opacity-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleFinalConfirm}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover disabled:cursor-not-allowed disabled:opacity-80"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Confirming...
                </>
              ) : (
                'Confirm Final Submission'
              )}
            </button>
          </div>
        </div>
      )}

      {step === 'success' && confirmedReceipt && (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-status-submitted-border bg-status-submitted-bg">
            <CheckCircle2
              className="h-7 w-7 text-status-submitted-dot"
              aria-hidden="true"
            />
          </div>

          <div className="rounded-[10px] border border-border-sand bg-canvas-ivory p-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-text-ash">Submission ID</p>
                <p className="je-code text-sm font-semibold text-text-ink">
                  {confirmedReceipt.submissionId}
                </p>
              </div>
              <StatusBadge
                status={ASSIGNMENT_STATUS.SUBMITTED}
                suffix={confirmedReceipt.isLate ? '(Late)' : ''}
              />
            </div>
            <p className="font-tabular mt-2 text-xs text-text-umber">
              Submitted {formatTimestamp(confirmedReceipt.submittedAt)}
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => {
                handleCloseAndReset()
                onViewReceipt?.()
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
            >
              <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
              View Receipt
            </button>
            <button
              type="button"
              onClick={() => {
                handleCloseAndReset()
                onReturnDashboard?.()
              }}
              className="rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  )
}
