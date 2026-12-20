import { useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { ModalShell } from '@/components/common'

/**
 * Canonical destructive Delete Assignment Confirmation modal (v2.0 §4.6).
 */
export function DeleteAssignmentModal({
  isOpen,
  assignment,
  onClose,
  onConfirmDelete,
}) {
  const [isDeleting, setIsDeleting] = useState(false)

  if (!assignment) return null

  async function handleDelete() {
    if (isDeleting) return
    setIsDeleting(true)
    await new Promise((resolve) => setTimeout(resolve, 250))
    onConfirmDelete(assignment)
    setIsDeleting(false)
    onClose()
  }

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Delete assignment?"
      subtitle="This action cannot be undone."
      maxWidthClass="max-w-[440px]"
      disableDismiss={isDeleting}
      headerSlot={
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-status-overdue-border bg-status-overdue-bg">
          <AlertTriangle
            className="h-5 w-5 text-status-overdue-dot"
            aria-hidden="true"
          />
        </div>
      }
    >
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-text-umber">
          Deleting{' '}
          <strong className="font-semibold text-text-ink">
            <span className="je-code mr-1 text-xs">{assignment.courseCode}</span>
            {assignment.title}
          </strong>{' '}
          permanently removes it from{' '}
          <strong className="font-semibold text-text-ink">
            {assignment.assignedCount} assigned{' '}
            {assignment.assignedCount === 1 ? 'student' : 'students'}
          </strong>
          , including{' '}
          <strong className="font-semibold text-text-ink">
            {assignment.submittedCount}{' '}
            {assignment.submittedCount === 1
              ? 'submission record'
              : 'submission records'}
          </strong>
          {assignment.overdueCount > 0 && (
            <>
              {' '}
              and{' '}
              <strong className="font-semibold text-status-overdue-text">
                {assignment.overdueCount} overdue{' '}
                {assignment.overdueCount === 1 ? 'alert' : 'alerts'}
              </strong>
            </>
          )}
          .
        </p>

        <div className="flex items-center justify-end gap-2.5 border-t border-border-sand pt-4">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-status-overdue-dot px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#b91c1c] disabled:cursor-not-allowed disabled:opacity-80"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Deleting...
              </>
            ) : (
              'Delete Assignment'
            )}
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
