import { useEffect, useMemo, useState } from 'react'
import { BellRing, Send } from 'lucide-react'
import { Avatar, ModalShell } from '@/components/common'
import {
  findStudentEffectiveSubmission,
  getAssignmentStatusForStudent,
  getEffectiveAssignedStudentIds,
} from '@/utils/assignmentUtils'
import { ASSIGNMENT_STATUS } from '@/utils/constants'

/**
 * Reusable modal allowing a Professor to send assignment reminders to:
 * - Unsubmitted students (Pending + Overdue; respects shared Group acks)
 * - All assigned students (respects All vs Selected assignment targeting)
 * - Selected students (explicitly picked from the assignment's effective audience)
 */
export function SendReminderModal({
  isOpen,
  assignment = null,
  courses = [],
  groups = [],
  submissionsByKey = {},
  usersById = {},
  onClose,
  onSend,
}) {
  const [scope, setScope] = useState('pending') // 'pending' | 'all' | 'selected'
  const [selectedIds, setSelectedIds] = useState([])
  const [customMessage, setCustomMessage] = useState('')
  const [error, setError] = useState('')

  const audience = useMemo(() => {
    if (!assignment) return []
    const ids = getEffectiveAssignedStudentIds(assignment, courses)
    return ids.map((studentId) => {
      const { submission } = findStudentEffectiveSubmission(
        assignment,
        studentId,
        submissionsByKey,
        groups,
      )
      const status = getAssignmentStatusForStudent(assignment, submission)
      return {
        studentId,
        user: usersById?.[studentId] ?? null,
        name: usersById?.[studentId]?.name ?? studentId,
        status,
        submitted: status === ASSIGNMENT_STATUS.SUBMITTED,
      }
    })
  }, [assignment, courses, submissionsByKey, groups, usersById])

  const pendingAudience = useMemo(
    () => audience.filter((entry) => !entry.submitted),
    [audience],
  )

  const assignmentId = assignment?.id ?? null

  useEffect(() => {
    if (isOpen && assignmentId) {
      setScope(pendingAudience.length > 0 ? 'pending' : 'all')
      setSelectedIds(pendingAudience.map((entry) => entry.studentId))
      setCustomMessage('')
      setError('')
    }
    // Reset only when modal opens or targets a different assignment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, assignmentId])

  if (!assignment) return null

  const recipientCount =
    scope === 'all'
      ? audience.length
      : scope === 'pending'
        ? pendingAudience.length
        : selectedIds.length

  function handleToggleStudent(studentId) {
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId],
    )
    if (error) setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (recipientCount === 0) {
      setError('Select at least one recipient to send a reminder.')
      return
    }
    const result = onSend({
      scope,
      targetStudentIds: scope === 'selected' ? selectedIds : null,
      customMessage,
    })
    if (result?.sentCount > 0) {
      onClose()
    } else {
      setError('No eligible recipients found for this reminder.')
    }
  }

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Send Assignment Reminder"
      subtitle={`${assignment.courseCode} · ${assignment.title}`}
      maxWidthClass="max-w-[480px]"
      headerSlot={
        <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-brand-sage-border bg-brand-sage-soft text-brand-pine">
          <BellRing className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="send-reminder-form"
            disabled={recipientCount === 0}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Send to {recipientCount} {recipientCount === 1 ? 'Student' : 'Students'}
          </button>
        </div>
      }
    >
      <form
        id="send-reminder-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-text-ink">
            Recipients
          </span>
          <div className="grid grid-cols-3 rounded-full bg-surface-linen p-1 text-[11px]">
            {[
              { key: 'pending', label: `Unsubmitted (${pendingAudience.length})` },
              { key: 'all', label: `All (${audience.length})` },
              { key: 'selected', label: 'Selected' },
            ].map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={scope === option.key}
                onClick={() => {
                  setScope(option.key)
                  if (error) setError('')
                }}
                className={`rounded-full px-2 py-1.5 font-semibold transition-colors ${
                  scope === option.key
                    ? 'bg-brand-spruce text-white'
                    : 'text-text-umber hover:text-text-ink'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {scope === 'selected' && (
          <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-[10px] border border-border-sand bg-canvas-ivory p-2.5">
            {audience.length === 0 ? (
              <p className="py-2 text-center text-xs text-text-ash">
                No students assigned to this coursework.
              </p>
            ) : (
              audience.map((entry) => (
                <label
                  key={entry.studentId}
                  className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2 py-1.5 hover:bg-surface-white"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(entry.studentId)}
                    onChange={() => handleToggleStudent(entry.studentId)}
                    className="h-4 w-4 shrink-0 rounded accent-brand-pine"
                  />
                  <Avatar user={entry.user} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-text-ink">
                      <span className="je-snow-name truncate">{entry.name}</span>
                    </p>
                    <p className="je-code text-[10px] text-text-ash">
                      {entry.studentId}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium text-text-umber">
                    {entry.status}
                  </span>
                </label>
              ))
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="reminder-message-input"
            className="mb-1 block text-xs font-medium text-text-ink"
          >
            Message <span className="font-normal text-text-ash">(optional custom note)</span>
          </label>
          <textarea
            id="reminder-message-input"
            rows={3}
            value={customMessage}
            onChange={(event) => setCustomMessage(event.target.value)}
            placeholder="Leave blank to send the standard deadline reminder message."
            className="w-full resize-none rounded-[8px] border border-border-sand bg-surface-white px-3 py-2 text-xs leading-relaxed text-text-ink placeholder:text-text-ash"
          />
        </div>

        {error && (
          <p role="alert" className="text-xs text-status-overdue-text">
            {error}
          </p>
        )}
      </form>
    </ModalShell>
  )
}
