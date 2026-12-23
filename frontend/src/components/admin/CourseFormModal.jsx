import { useEffect, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Avatar, ModalShell } from '@/components/common'

/**
 * Lightweight modal form for Professors to create a new course.
 */
export function CourseFormModal({
  isOpen,
  students = [],
  onClose,
  onCreate,
}) {
  const [code, setCode] = useState('')
  const [title, setTitle] = useState('')
  const [term, setTerm] = useState('Fall 2026')
  const [enrolledStudentIds, setEnrolledStudentIds] = useState([])
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setCode('')
      setTitle('')
      setTerm('Fall 2026')
      setEnrolledStudentIds([])
      setErrors({})
      setIsSaving(false)
    }
  }, [isOpen])

  function handleToggleStudent(studentId) {
    setEnrolledStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId],
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSaving) return

    setIsSaving(true)
    setErrors({})
    await new Promise((resolve) => setTimeout(resolve, 200))

    const result = onCreate({ code, title, term, enrolledStudentIds })
    setIsSaving(false)

    if (!result?.ok) {
      setErrors(result?.errors ?? { form: result?.error || 'Could not create course.' })
      return
    }
    onClose()
  }

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Create Course"
      subtitle="Courses belong to your Professor account and appear as dashboard cards."
      maxWidthClass="max-w-[460px]"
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
            form="course-create-form"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover disabled:cursor-not-allowed disabled:opacity-80"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Creating...
              </>
            ) : (
              'Create Course'
            )}
          </button>
        </div>
      }
    >
      <form
        id="course-create-form"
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

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="course-code"
              className="mb-1 block text-xs font-medium text-text-ink"
            >
              Course Code *
            </label>
            <input
              id="course-code"
              type="text"
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
                if (errors.code) setErrors((prev) => ({ ...prev, code: undefined }))
              }}
              placeholder="e.g., CS-420"
              aria-invalid={Boolean(errors.code)}
              className={`je-code w-full rounded-[8px] border bg-surface-white px-3 py-2 text-xs text-text-ink placeholder:font-sans placeholder:text-text-ash ${
                errors.code ? 'border-status-overdue-dot' : 'border-border-sand'
              }`}
            />
            {errors.code && (
              <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                {errors.code}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="course-term"
              className="mb-1 block text-xs font-medium text-text-ink"
            >
              Term *
            </label>
            <input
              id="course-term"
              type="text"
              value={term}
              onChange={(event) => {
                setTerm(event.target.value)
                if (errors.term) setErrors((prev) => ({ ...prev, term: undefined }))
              }}
              placeholder="Fall 2026"
              aria-invalid={Boolean(errors.term)}
              className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink placeholder:text-text-ash ${
                errors.term ? 'border-status-overdue-dot' : 'border-border-sand'
              }`}
            />
            {errors.term && (
              <p role="alert" className="mt-1 text-[11px] text-status-overdue-text">
                {errors.term}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="course-title"
            className="mb-1 block text-xs font-medium text-text-ink"
          >
            Course Title *
          </label>
          <input
            id="course-title"
            type="text"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }))
            }}
            placeholder="e.g., Operating Systems Design"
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

        <div className="space-y-2 border-t border-border-sand pt-3">
          <p className="text-xs font-medium text-text-ink">
            Enroll Students{' '}
            <span className="font-normal text-text-ash">
              (optional · {enrolledStudentIds.length} selected)
            </span>
          </p>

          {students.length === 0 ? (
            <p className="text-xs text-text-ash">No student accounts available.</p>
          ) : (
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-[10px] border border-border-sand bg-canvas-ivory p-2">
              {students.map((student) => (
                <label
                  key={student.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-[7px] px-2 py-1.5 transition-colors hover:bg-surface-white"
                >
                  <input
                    type="checkbox"
                    checked={enrolledStudentIds.includes(student.id)}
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
                </label>
              ))}
            </div>
          )}
        </div>
      </form>
    </ModalShell>
  )
}
