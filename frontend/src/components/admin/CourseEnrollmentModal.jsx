import { UserMinus, UserPlus } from 'lucide-react'
import { Avatar, ModalShell } from '@/components/common'

/**
 * Course enrolment management modal for Professors.
 * Lists currently enrolled students (with Remove preserving submission history)
 * and available registered/seeded students NOT yet enrolled (with Add).
 */
export function CourseEnrollmentModal({
  isOpen,
  course,
  students = [],
  onClose,
  onEnroll,
  onUnenroll,
}) {
  if (!course) return null

  const enrolledSet = new Set(course.enrolledStudentIds ?? [])
  const enrolledStudents = students.filter((student) => enrolledSet.has(student.id))
  const availableStudents = students.filter((student) => !enrolledSet.has(student.id))

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Manage Enrolled Students"
      subtitle={`${course.code} · ${course.title}`}
      maxWidthClass="max-w-[540px]"
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
          >
            Done
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Enrolled Students */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold tracking-[0.04em] text-text-ash uppercase">
            Enrolled Students ({enrolledStudents.length})
          </h3>
          {enrolledStudents.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-border-sand bg-canvas-ivory px-3.5 py-4 text-center text-xs text-text-ash">
              No students enrolled in this course yet.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {enrolledStudents.map((student) => (
                <li
                  key={student.id}
                  className="flex items-center justify-between gap-3 rounded-[8px] border border-border-sand bg-canvas-ivory px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar user={student} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-text-ink">
                        <span className="je-snow-name truncate">{student.name}</span>
                      </p>
                      <p className="je-code truncate text-[10px] text-text-ash">
                        {student.id} · {student.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnenroll(student)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-border-sand bg-surface-white px-2.5 py-1 text-[11px] font-semibold text-text-umber transition-colors hover:border-status-overdue-border hover:bg-status-overdue-bg hover:text-status-overdue-text"
                  >
                    <UserMinus className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-text-ash">
            Removing a student removes them from this course&apos;s groups (transferring
            leadership if needed, or deleting an empty group) while preserving all
            historical submission records.
          </p>
        </section>

        {/* Available Students to Add */}
        <section className="space-y-2 border-t border-border-sand pt-4">
          <h3 className="text-xs font-semibold tracking-[0.04em] text-text-ash uppercase">
            Add Registered Students ({availableStudents.length})
          </h3>
          {availableStudents.length === 0 ? (
            <p className="rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-4 text-center text-xs text-text-ash">
              All registered students are already enrolled in this course.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {availableStudents.map((student) => (
                <li
                  key={student.id}
                  className="flex items-center justify-between gap-3 rounded-[8px] border border-border-sand bg-surface-white px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar user={student} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-text-ink">
                        <span className="je-snow-name truncate">{student.name}</span>
                      </p>
                      <p className="je-code truncate text-[10px] text-text-ash">
                        {student.id} · {student.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnroll(student)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[6px] bg-brand-pine px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-brand-pine-hover"
                  >
                    <UserPlus className="h-3 w-3" aria-hidden="true" />
                    Add
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </ModalShell>
  )
}
