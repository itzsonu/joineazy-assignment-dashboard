import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, Loader2, Plus, Trash2, UserRound, Users, X } from 'lucide-react'
import { Avatar } from '@/components/common'
import { useEscapeKey } from '@/hooks/useEscapeKey'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import {
  splitIsoToDateAndTime,
  toDatetimeLocalValue,
  validateAssignmentForm,
} from '@/utils/adminUtils'
import { makeSubmissionKey } from '@/utils/assignmentUtils'
import { ASSIGNMENT_TARGETS, SUBMISSION_TYPES } from '@/utils/constants'

let driveRowCounter = 0

function makeDriveRowId() {
  driveRowCounter += 1
  return `drive-row-${Date.now()}-${driveRowCounter}`
}

function buildInitialForm(mode, assignment, students) {
  if (mode === 'edit' && assignment) {
    const { date, time } = splitIsoToDateAndTime(assignment.dueDate)
    const initialTarget =
      assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
        ? ASSIGNMENT_TARGETS.ALL
        : ASSIGNMENT_TARGETS.SELECTED
    return {
      courseCode: assignment.courseCode ?? '',
      title: assignment.title ?? '',
      description: assignment.description ?? '',
      dueDate: toDatetimeLocalValue(assignment.dueDate),
      deadlineDate: date,
      deadlineTime: time,
      oneDriveLink: assignment.oneDriveLink ?? '',
      submissionType:
        assignment.submissionType === SUBMISSION_TYPES.GROUP
          ? SUBMISSION_TYPES.GROUP
          : SUBMISSION_TYPES.INDIVIDUAL,
      driveLinks:
        assignment.driveLinks?.length > 0
          ? assignment.driveLinks.map((link) => ({
              rowId: makeDriveRowId(),
              id: link.id,
              label: link.label ?? '',
              url: link.url ?? '',
              isDemoPlaceholder: Boolean(link.isDemoPlaceholder),
              ...(link.placeholderProvider === 'onedrive'
                ? { placeholderProvider: 'onedrive' }
                : {}),
            }))
          : [],
      rubricText: (assignment.rubric ?? []).join('\n'),
      assignmentTarget: initialTarget,
      assignedStudentIds: [...(assignment.assignedStudentIds ?? [])],
    }
  }

  return {
    courseCode: '',
    title: '',
    description: '',
    dueDate: '',
    deadlineDate: '',
    deadlineTime: '23:59',
    oneDriveLink: '',
    submissionType: SUBMISSION_TYPES.INDIVIDUAL,
    driveLinks: [],
    rubricText: '',
    assignmentTarget: ASSIGNMENT_TARGETS.ALL,
    assignedStudentIds: students.map((student) => student.id),
  }
}

/**
 * Canonical Slide-Over Drawer (desktop/tablet) / Bottom Sheet (mobile)
 * for BOTH blank Create Assignment and Edit Assignment workflows (v2.0 §4.6).
 */
export function AssignmentFormDrawer({
  isOpen,
  mode = 'create', // 'create' | 'edit'
  assignment = null,
  students = [],
  submissionsByKey = {},
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(() => buildInitialForm(mode, assignment, students))
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialForm(mode, assignment, students))
      setErrors({})
      setIsSaving(false)
    }
  }, [isOpen, mode, assignment, students])

  useEscapeKey(isOpen && !isSaving, onClose)
  const trapRef = useFocusTrap(isOpen)

  useEffect(() => {
    if (!isOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  if (!isOpen || typeof document === 'undefined') return null

  const isEdit = mode === 'edit'
  const isAllMode = form.assignmentTarget === ASSIGNMENT_TARGETS.ALL

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  function handleToggleAllMode(selectAll) {
    setForm((prev) => ({
      ...prev,
      assignmentTarget: selectAll
        ? ASSIGNMENT_TARGETS.ALL
        : ASSIGNMENT_TARGETS.SELECTED,
      assignedStudentIds: selectAll
        ? students.map((student) => student.id)
        : prev.assignmentTarget === ASSIGNMENT_TARGETS.ALL
          ? []
          : prev.assignedStudentIds,
    }))
    if (errors.assignedStudentIds) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next.assignedStudentIds
        return next
      })
    }
  }

  function handleToggleStudent(studentId) {
    setForm((prev) => {
      const exists = prev.assignedStudentIds.includes(studentId)
      const nextIds = exists
        ? prev.assignedStudentIds.filter((id) => id !== studentId)
        : [...prev.assignedStudentIds, studentId]
      return {
        ...prev,
        // Changing individual checkboxes always puts the assignment in explicit Selected mode.
        assignmentTarget: ASSIGNMENT_TARGETS.SELECTED,
        assignedStudentIds: nextIds,
      }
    })
    if (errors.assignedStudentIds) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next.assignedStudentIds
        return next
      })
    }
  }

  function handleAddDriveLink() {
    updateField('driveLinks', [
      ...form.driveLinks,
      { rowId: makeDriveRowId(), label: '', url: '', isDemoPlaceholder: false },
    ])
  }

  function handleUpdateDriveLink(index, patch) {
    const nextLinks = form.driveLinks.map((link, i) =>
      i === index ? { ...link, ...patch } : link,
    )
    setForm((prev) => ({ ...prev, driveLinks: nextLinks }))
    if (errors.driveLinks) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next.driveLinks
        return next
      })
    }
  }

  function handleRemoveDriveLink(index) {
    setForm((prev) => ({
      ...prev,
      driveLinks: prev.driveLinks.filter((_, i) => i !== index),
    }))
    if (errors.driveLinks) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next.driveLinks
        return next
      })
    }
  }

  // Warn if editing removes a student who already has a locked submission.
  const removedWithSubmission =
    isEdit && assignment
      ? assignment.assignedStudentIds.filter(
          (studentId) =>
            !form.assignedStudentIds.includes(studentId) &&
            Boolean(submissionsByKey[makeSubmissionKey(assignment.id, studentId)]),
        )
      : []

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSaving) return

    const combinedDueDate =
      form.deadlineDate && form.deadlineTime
        ? `${form.deadlineDate}T${form.deadlineTime}`
        : ''
    const formForValidation = { ...form, dueDate: combinedDueDate }
    const validation = validateAssignmentForm(formForValidation)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }

    setIsSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 250))

    const payload = {
      courseCode: form.courseCode,
      title: form.title,
      description: form.description,
      dueDate: combinedDueDate,
      oneDriveLink: form.oneDriveLink,
      submissionType: form.submissionType,
      driveLinks: form.driveLinks,
      rubric: form.rubricText.split('\n').filter((line) => line.trim()),
      assignmentTarget: form.assignmentTarget,
      assignedStudentIds: form.assignedStudentIds,
    }

    const result = onSave(payload)
    setIsSaving(false)

    if (!result?.ok) {
      setErrors({ form: result?.error || 'Could not save assignment.' })
      return
    }
    onClose()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-end md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? `Edit ${assignment?.courseCode}` : 'Create Assignment'}
    >
      <button
        type="button"
        aria-label="Close drawer"
        disabled={isSaving}
        onClick={onClose}
        className="je-animate-fade absolute inset-0 bg-[#0B0F0D]/50 backdrop-blur-[1px]"
      />

      <div
        ref={trapRef}
        tabIndex={-1}
        className="je-animate-drawer relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full min-w-0 flex-col overflow-hidden rounded-t-[20px] border-t border-border-sand bg-surface-white md:h-[100dvh] md:max-h-[100dvh] md:max-w-[460px] md:rounded-t-none md:border-t-0 md:border-l"
        style={{ boxShadow: 'var(--shadow-drawer)' }}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <span className="h-1 w-10 rounded-full bg-border-sand" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border-sand px-6 py-4">
          <div>
            <h2 className="je-heading-editorial text-xl text-text-ink">
              {isEdit
                ? `Edit Assignment · ${assignment?.courseCode}`
                : 'Create Assignment'}
            </h2>
            <p className="mt-0.5 text-xs text-text-umber">
              {isEdit
                ? 'Update deadline, materials, or assigned students.'
                : 'Publish coursework and attach Google Drive materials.'}
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-text-ash hover:bg-canvas-ivory hover:text-text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="assignment-form"
          onSubmit={handleSubmit}
          noValidate
          className="min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-5 py-4 sm:px-6 sm:py-5"
        >
          {errors.form && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-2.5 text-xs text-status-overdue-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errors.form}</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label
                htmlFor="asgn-code"
                className="mb-1 block text-xs font-medium text-text-ink"
              >
                Course Code *
              </label>
              <input
                id="asgn-code"
                type="text"
                value={form.courseCode}
                onChange={(e) => updateField('courseCode', e.target.value)}
                placeholder="e.g., CS-420"
                className={`je-code w-full rounded-[8px] border bg-surface-white px-3 py-2 text-xs text-text-ink placeholder:font-sans placeholder:text-text-ash ${
                  errors.courseCode ? 'border-status-overdue-dot' : 'border-border-sand'
                }`}
              />
              {errors.courseCode && (
                <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                  {errors.courseCode}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="asgn-title"
                className="mb-1 block text-xs font-medium text-text-ink"
              >
                Assignment Title *
              </label>
              <input
                id="asgn-title"
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g., Concurrency Control Case Study"
                className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink placeholder:text-text-ash ${
                  errors.title ? 'border-status-overdue-dot' : 'border-border-sand'
                }`}
              />
              {errors.title && (
                <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                  {errors.title}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="asgn-due-date"
                className="mb-1 block text-xs font-medium text-text-ink"
              >
                Deadline Date *
              </label>
              <input
                id="asgn-due-date"
                type="date"
                value={form.deadlineDate}
                onChange={(e) => {
                  const nextDate = e.target.value
                  setForm((prev) => ({
                    ...prev,
                    deadlineDate: nextDate,
                    dueDate:
                      nextDate && prev.deadlineTime
                        ? `${nextDate}T${prev.deadlineTime}`
                        : '',
                  }))
                  if (errors.dueDate) {
                    setErrors((prev) => ({ ...prev, dueDate: undefined }))
                  }
                }}
                className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink ${
                  errors.dueDate ? 'border-status-overdue-dot' : 'border-border-sand'
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="asgn-due-time"
                className="mb-1 block text-xs font-medium text-text-ink"
              >
                Deadline Time *
              </label>
              <input
                id="asgn-due-time"
                type="time"
                value={form.deadlineTime}
                onChange={(e) => {
                  const nextTime = e.target.value
                  setForm((prev) => ({
                    ...prev,
                    deadlineTime: nextTime,
                    dueDate:
                      prev.deadlineDate && nextTime
                        ? `${prev.deadlineDate}T${nextTime}`
                        : '',
                  }))
                  if (errors.dueDate) {
                    setErrors((prev) => ({ ...prev, dueDate: undefined }))
                  }
                }}
                className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink ${
                  errors.dueDate ? 'border-status-overdue-dot' : 'border-border-sand'
                }`}
              />
            </div>
          </div>
          {errors.dueDate && (
            <p role="alert" className="-mt-2 text-[11px] text-status-overdue-text">
              {errors.dueDate}
            </p>
          )}

          <div>
            <label
              htmlFor="asgn-onedrive"
              className="mb-1 block text-xs font-medium text-text-ink"
            >
              OneDrive Link{' '}
              <span className="font-normal text-text-ash">(optional if Drive links exist)</span>
            </label>
            <input
              id="asgn-onedrive"
              type="url"
              value={form.oneDriveLink}
              onChange={(e) => updateField('oneDriveLink', e.target.value)}
              placeholder="https://onedrive.live.com/... or https://1drv.ms/..."
              aria-invalid={Boolean(errors.oneDriveLink)}
              className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-xs text-text-ink placeholder:text-text-ash ${
                errors.oneDriveLink ? 'border-status-overdue-dot' : 'border-border-sand'
              }`}
            />
            {errors.oneDriveLink && (
              <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                {errors.oneDriveLink}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-text-ink">
              Submission Type *
            </span>
            <div
              className="grid grid-cols-2 rounded-full bg-surface-linen p-1"
              role="tablist"
              aria-label="Select submission type"
            >
              <button
                type="button"
                role="tab"
                aria-selected={form.submissionType === SUBMISSION_TYPES.INDIVIDUAL}
                onClick={() => updateField('submissionType', SUBMISSION_TYPES.INDIVIDUAL)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  form.submissionType === SUBMISSION_TYPES.INDIVIDUAL
                    ? 'bg-brand-pine text-white'
                    : 'text-text-umber hover:text-text-ink'
                }`}
              >
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                Individual
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={form.submissionType === SUBMISSION_TYPES.GROUP}
                onClick={() => updateField('submissionType', SUBMISSION_TYPES.GROUP)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  form.submissionType === SUBMISSION_TYPES.GROUP
                    ? 'bg-brand-spruce text-white'
                    : 'text-text-umber hover:text-text-ink'
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Group
              </button>
            </div>
            {errors.submissionType && (
              <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                {errors.submissionType}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="asgn-desc"
              className="mb-1 block text-xs font-medium text-text-ink"
            >
              Description *
            </label>
            <textarea
              id="asgn-desc"
              rows={3}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Outline deliverables, expectations, and submission instructions..."
              className={`w-full resize-none rounded-[8px] border bg-surface-white px-3 py-2 text-xs leading-relaxed text-text-ink placeholder:text-text-ash ${
                errors.description ? 'border-status-overdue-dot' : 'border-border-sand'
              }`}
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                {errors.description}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="asgn-rubric"
              className="mb-1 block text-xs font-medium text-text-ink"
            >
              Rubric Checklist{' '}
              <span className="font-normal text-text-ash">(optional, one per line)</span>
            </label>
            <textarea
              id="asgn-rubric"
              rows={2}
              value={form.rubricText}
              onChange={(e) => updateField('rubricText', e.target.value)}
              placeholder="Include benchmark charts&#10;Document trade-offs clearly"
              className="w-full resize-none rounded-[8px] border border-border-sand bg-surface-white px-3 py-2 text-xs text-text-ink placeholder:text-text-ash"
            />
          </div>

          {/* Google Drive Reference Links */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-ink">
                Google Drive Reference Links
              </span>
              <button
                type="button"
                onClick={handleAddDriveLink}
                className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-semibold text-brand-pine hover:bg-brand-sage-soft"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Drive Link
              </button>
            </div>

            {form.driveLinks.length === 0 ? (
              <p className="rounded-[8px] border border-dashed border-border-sand bg-canvas-ivory px-3 py-2.5 text-[11px] text-text-ash">
                No reference links attached. Click &ldquo;+ Add Drive Link&rdquo; to
                attach a real Google Drive share link or mark a demo placeholder.
              </p>
            ) : (
              <div className="space-y-2.5">
                {form.driveLinks.map((link, idx) => (
                  <div
                    key={link.rowId}
                    className="space-y-2 rounded-[8px] border border-border-sand bg-canvas-ivory p-3"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={link.label}
                        onChange={(e) =>
                          handleUpdateDriveLink(idx, { label: e.target.value })
                        }
                        placeholder="Display label (e.g., Lab_Spec.pdf)"
                        className="min-w-0 flex-1 rounded-[6px] border border-border-sand bg-surface-white px-2.5 py-1.5 text-xs text-text-ink placeholder:text-text-ash"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDriveLink(idx)}
                        aria-label="Remove Drive link"
                        className="rounded p-1 text-text-ash hover:bg-surface-white hover:text-status-overdue-text"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {!link.isDemoPlaceholder && (
                      <input
                        type="url"
                        value={link.url}
                        onChange={(e) =>
                          handleUpdateDriveLink(idx, { url: e.target.value })
                        }
                        placeholder="https://drive.google.com/file/d/.../view"
                        className="w-full rounded-[6px] border border-border-sand bg-surface-white px-2.5 py-1.5 text-xs text-text-ink placeholder:text-text-ash"
                      />
                    )}

                    <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-text-umber">
                      <input
                        type="checkbox"
                        checked={Boolean(link.isDemoPlaceholder)}
                        onChange={(e) =>
                          handleUpdateDriveLink(idx, {
                            isDemoPlaceholder: e.target.checked,
                            url: e.target.checked ? '' : link.url,
                          })
                        }
                        className="h-3.5 w-3.5 rounded accent-brand-pine"
                      />
                      Mark as demo placeholder (no external URL linked)
                    </label>

                    {errors.driveLinks?.[idx] && (
                      <p role="alert" className="text-[11px] text-status-overdue-text">
                        {errors.driveLinks[idx]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Student Allocation Toggle & Checklist */}
          <div className="space-y-2.5 border-t border-border-sand pt-4">
            <span className="block text-xs font-medium text-text-ink">
              Assign To *{' '}
              {isAllMode
                ? `(All enrolled students · dynamically synced)`
                : `(${form.assignedStudentIds.length} of ${students.length} selected)`}
            </span>

            <div className="grid grid-cols-2 rounded-full bg-surface-linen p-1">
              <button
                type="button"
                aria-pressed={isAllMode}
                onClick={() => handleToggleAllMode(true)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isAllMode
                    ? 'bg-brand-spruce text-white'
                    : 'text-text-umber hover:text-text-ink'
                }`}
              >
                All Students ({students.length})
              </button>
              <button
                type="button"
                aria-pressed={!isAllMode}
                onClick={() => handleToggleAllMode(false)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  !isAllMode
                    ? 'bg-brand-spruce text-white'
                    : 'text-text-umber hover:text-text-ink'
                }`}
              >
                Selected Students
              </button>
            </div>

            <div className="space-y-1.5 rounded-[10px] border border-border-sand bg-canvas-ivory p-2.5">
              {students.map((student) => {
                const checked = form.assignedStudentIds.includes(student.id)
                const hasSubmitted =
                  isEdit &&
                  assignment &&
                  Boolean(
                    submissionsByKey[makeSubmissionKey(assignment.id, student.id)],
                  )

                return (
                  <label
                    key={student.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2 py-1.5 transition-colors hover:bg-surface-white"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleStudent(student.id)}
                      className="h-4 w-4 shrink-0 rounded accent-brand-pine"
                    />
                    <Avatar user={student} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-text-ink">
                        <span className="je-snow-name truncate">{student.name}</span>
                      </p>
                      <p className="je-code text-[10px] text-text-ash">
                        {student.id}
                      </p>
                    </div>
                    {hasSubmitted && (
                      <span className="rounded-full border border-status-submitted-border bg-status-submitted-bg px-2 py-0.5 text-[10px] font-semibold text-status-submitted-text">
                        Submitted
                      </span>
                    )}
                  </label>
                )
              })}
            </div>

            {errors.assignedStudentIds && (
              <p role="alert" className="text-[11px] text-status-overdue-text">
                {errors.assignedStudentIds}
              </p>
            )}

            {removedWithSubmission.length > 0 && (
              <p className="rounded-[8px] border border-status-pending-border bg-status-pending-bg px-3 py-2 text-[11px] text-status-pending-text">
                Note: Unassigning {removedWithSubmission.length}{' '}
                {removedWithSubmission.length === 1 ? 'student' : 'students'} hides
                this assignment from their portal, while preserving their existing
                submission record if re-assigned later.
              </p>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="relative z-[1] flex shrink-0 items-center justify-end gap-2.5 border-t border-border-sand bg-surface-white px-6 py-4">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="assignment-form"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover disabled:cursor-not-allowed disabled:opacity-80"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : isEdit ? (
              'Save Changes'
            ) : (
              'Publish Assignment'
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
