import { useEffect, useState } from 'react'
import { AlertCircle, Loader2, Users, UserRound } from 'lucide-react'
import { ModalShell } from '@/components/common'
import {
  splitIsoToDateAndTime,
  validateCourseAssignmentForm,
} from '@/utils/adminUtils'
import { SUBMISSION_TYPES } from '@/utils/constants'

function buildInitialState(mode, assignment) {
  if (mode === 'edit' && assignment) {
    const { date, time } = splitIsoToDateAndTime(assignment.dueDate)
    return {
      title: assignment.title ?? '',
      description: assignment.description ?? '',
      deadlineDate: date,
      deadlineTime: time,
      oneDriveLink: assignment.oneDriveLink ?? '',
      submissionType:
        assignment.submissionType === SUBMISSION_TYPES.GROUP
          ? SUBMISSION_TYPES.GROUP
          : SUBMISSION_TYPES.INDIVIDUAL,
    }
  }

  return {
    title: '',
    description: '',
    deadlineDate: '',
    deadlineTime: '23:59',
    oneDriveLink: '',
    submissionType: SUBMISSION_TYPES.INDIVIDUAL,
  }
}

/**
 * Course-scoped Create / Edit Assignment modal for Professors.
 * Enforces exact date + time deadlines, OneDrive HTTPS links, and Individual/Group type
 * while preserving existing Google Drive links and submission records on edit.
 */
export function CourseAssignmentModal({
  isOpen,
  mode = 'create',
  course = null,
  assignment = null,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(() => buildInitialState(mode, assignment))
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(mode, assignment))
      setErrors({})
      setIsSaving(false)
    }
  }, [isOpen, mode, assignment])

  const isEdit = mode === 'edit'
  const hasExistingDriveLinks = Boolean(
    isEdit && assignment?.driveLinks && assignment.driveLinks.length > 0,
  )

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSaving) return

    const validation = validateCourseAssignmentForm(form, {
      // Allow keeping existing Google Drive links intact when editing a legacy assignment.
      requireOneDrive: !hasExistingDriveLinks,
    })
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }

    const combinedIso = new Date(`${form.deadlineDate}T${form.deadlineTime}`).toISOString()

    setIsSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 200))

    const result = onSave({
      courseId: course?.id ?? assignment?.courseId,
      courseCode: course?.code ?? assignment?.courseCode,
      title: form.title,
      description: form.description,
      dueDate: combinedIso,
      oneDriveLink: form.oneDriveLink,
      submissionType: form.submissionType,
      // Preserve enrolled cohort on create; preserve existing roster/links on edit.
      assignedStudentIds: isEdit
        ? assignment?.assignedStudentIds
        : course?.enrolledStudentIds ?? [],
      driveLinks: isEdit ? assignment?.driveLinks : [],
    })
    setIsSaving(false)

    if (!result?.ok) {
      setErrors({ form: result?.error || 'Could not save assignment.' })
      return
    }
    onClose()
  }

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Assignment' : 'Create Assignment'}
      subtitle={
        course ? `${course.code} · ${course.title}` : assignment?.courseCode ?? ''
      }
      maxWidthClass="max-w-[520px]"
      disableDismiss={isSaving}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2.5">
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
            form="course-assignment-form"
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
              'Create Assignment'
            )}
          </button>
        </div>
      }
    >
      <form
        id="course-assignment-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {errors.form && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-2 text-xs text-status-overdue-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="ca-title"
            className="mb-1 block text-xs font-medium text-text-ink"
          >
            Assignment Title *
          </label>
          <input
            id="ca-title"
            type="text"
            value={form.title}
            onChange={(event) => updateField('title', event.target.value)}
            placeholder="e.g., Raft Failover Simulation Report"
            aria-invalid={Boolean(errors.title)}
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

        <div>
          <label
            htmlFor="ca-description"
            className="mb-1 block text-xs font-medium text-text-ink"
          >
            Description *
          </label>
          <textarea
            id="ca-description"
            rows={3}
            value={form.description}
            onChange={(event) => updateField('description', event.target.value)}
            placeholder="Describe deliverables, requirements, and grading expectations..."
            aria-invalid={Boolean(errors.description)}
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ca-date"
              className="mb-1 block text-xs font-medium text-text-ink"
            >
              Deadline Date *
            </label>
            <input
              id="ca-date"
              type="date"
              value={form.deadlineDate}
              onChange={(event) => updateField('deadlineDate', event.target.value)}
              aria-invalid={Boolean(errors.deadlineDate)}
              className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink ${
                errors.deadlineDate ? 'border-status-overdue-dot' : 'border-border-sand'
              }`}
            />
            {errors.deadlineDate && (
              <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                {errors.deadlineDate}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="ca-time"
              className="mb-1 block text-xs font-medium text-text-ink"
            >
              Deadline Time *
            </label>
            <input
              id="ca-time"
              type="time"
              value={form.deadlineTime}
              onChange={(event) => updateField('deadlineTime', event.target.value)}
              aria-invalid={Boolean(errors.deadlineTime)}
              className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink ${
                errors.deadlineTime ? 'border-status-overdue-dot' : 'border-border-sand'
              }`}
            />
            {errors.deadlineTime && (
              <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                {errors.deadlineTime}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="ca-onedrive"
            className="mb-1 block text-xs font-medium text-text-ink"
          >
            OneDrive Link {hasExistingDriveLinks ? '(optional while Drive links exist)' : '*'}
          </label>
          <input
            id="ca-onedrive"
            type="url"
            value={form.oneDriveLink}
            onChange={(event) => updateField('oneDriveLink', event.target.value)}
            placeholder="https://onedrive.live.com/... or https://1drv.ms/..."
            aria-invalid={Boolean(errors.oneDriveLink)}
            className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-xs text-text-ink placeholder:text-text-ash ${
              errors.oneDriveLink ? 'border-status-overdue-dot' : 'border-border-sand'
            }`}
          />
          {errors.oneDriveLink ? (
            <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
              {errors.oneDriveLink}
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-text-ash">
              Accepts HTTPS links from <span className="je-code">onedrive.live.com</span>,{' '}
              <span className="je-code">1drv.ms</span>, or{' '}
              <span className="je-code">*.sharepoint.com</span>.
              {hasExistingDriveLinks
                ? ` Existing ${assignment.driveLinks.length} Google Drive link(s) will be preserved.`
                : ''}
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
      </form>
    </ModalShell>
  )
}
