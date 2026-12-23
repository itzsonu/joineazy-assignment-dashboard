import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Pencil,
  Plus,
  UserRound,
  Users,
} from 'lucide-react'
import { OneDriveIcon } from '@/assets/icons'
import {
  AdminEmptyState,
  CourseAssignmentModal,
} from '@/components/admin'
import { DriveLinkCard, ModalShell } from '@/components/common'
import { useAssignments, useAuth, useCourses, useToast } from '@/hooks'
import {
  formatDueDateTime,
  isDeadlinePast,
  isValidOneDriveUrl,
} from '@/utils/assignmentUtils'
import { ROUTES, SUBMISSION_TYPES } from '@/utils/constants'

function SubmissionTypeBadge({ type }) {
  const isGroup = type === SUBMISSION_TYPES.GROUP
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        isGroup
          ? 'border-accent-terracotta-border bg-accent-terracotta-soft text-accent-terracotta-text'
          : 'border-brand-sage-border bg-brand-sage-soft text-brand-pine'
      }`}
    >
      {isGroup ? (
        <Users className="h-3 w-3" aria-hidden="true" />
      ) : (
        <UserRound className="h-3 w-3" aria-hidden="true" />
      )}
      {isGroup ? 'Group' : 'Individual'}
    </span>
  )
}

function DeadlineStatusBadge({ dueDate }) {
  const overdue = isDeadlinePast(dueDate)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        overdue
          ? 'border-status-overdue-border bg-status-overdue-bg text-status-overdue-text'
          : 'border-status-pending-border bg-status-pending-bg text-status-pending-text'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          overdue ? 'bg-status-overdue-dot' : 'bg-status-pending-dot'
        }`}
      />
      {overdue ? 'Overdue' : 'Upcoming'}
    </span>
  )
}

/**
 * Professor course-specific assignments page:
 * Shows only assignments belonging to the selected course owned by the current Professor.
 */
export function AdminCourseAssignmentsPage() {
  const { courseId } = useParams()
  const { currentUser } = useAuth()
  const { getCourseById } = useCourses()
  const { getAssignmentsForAdmin, createAssignment, updateAssignment } =
    useAssignments()
  const { showToast } = useToast()

  const [formState, setFormState] = useState({
    open: false,
    mode: 'create',
    assignment: null,
  })
  const [detailAssignmentId, setDetailAssignmentId] = useState(null)

  const course = getCourseById(courseId)
  const isOwner = Boolean(course && course.instructorId === currentUser?.id)

  const courseAssignments = useMemo(() => {
    if (!isOwner || !course) return []
    return getAssignmentsForAdmin(currentUser?.id)
      .filter(
        (item) =>
          item.courseId === course.id ||
          (!item.courseId && item.courseCode === course.code),
      )
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
  }, [isOwner, course, getAssignmentsForAdmin, currentUser?.id])

  const detailAssignment = useMemo(
    () =>
      detailAssignmentId
        ? courseAssignments.find((item) => item.id === detailAssignmentId) ?? null
        : null,
    [courseAssignments, detailAssignmentId],
  )

  if (!isOwner) {
    return (
      <div className="space-y-5">
        <Link
          to={ROUTES.ADMIN_HOME}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber transition-colors hover:text-brand-pine"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>
        <AdminEmptyState
          variant="no-assignments"
          title="Course unavailable"
          description="This course does not exist or belongs to another Professor."
        />
      </div>
    )
  }

  function handleSaveAssignment(payload) {
    if (formState.mode === 'edit' && formState.assignment) {
      const result = updateAssignment({
        assignmentId: formState.assignment.id,
        adminId: currentUser.id,
        payload,
      })
      if (result.ok) {
        showToast({
          variant: 'success',
          message: `Updated "${result.assignment.title}" — existing submissions preserved`,
        })
      }
      return result
    }

    const result = createAssignment({
      adminId: currentUser.id,
      payload,
    })
    if (result.ok) {
      showToast({
        variant: 'success',
        message: `Created "${result.assignment.title}" in ${course.code}`,
      })
    }
    return result
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to={ROUTES.ADMIN_HOME}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-umber transition-colors hover:text-brand-pine"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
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
              {course.enrolledStudentIds.length} enrolled{' '}
              {course.enrolledStudentIds.length === 1 ? 'student' : 'students'} ·{' '}
              {courseAssignments.length}{' '}
              {courseAssignments.length === 1 ? 'assignment' : 'assignments'}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setFormState({ open: true, mode: 'create', assignment: null })
            }
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Assignment
          </button>
        </header>
      </div>

      {courseAssignments.length === 0 ? (
        <AdminEmptyState
          variant="no-assignments"
          title="No assignments in this course yet"
          description="Create your first assignment with a deadline, OneDrive link, and submission type."
          action={
            <button
              type="button"
              onClick={() =>
                setFormState({ open: true, mode: 'create', assignment: null })
              }
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Assignment
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {courseAssignments.map((assignment) => {
            const hasOneDrive = isValidOneDriveUrl(assignment.oneDriveLink)
            return (
              <article
                key={assignment.id}
                className="je-card flex flex-col gap-4 p-5 transition-colors hover:border-brand-pine/45 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SubmissionTypeBadge type={assignment.submissionType} />
                    <DeadlineStatusBadge dueDate={assignment.dueDate} />
                  </div>

                  <h2 className="text-base font-semibold text-text-ink">
                    <button
                      type="button"
                      onClick={() => setDetailAssignmentId(assignment.id)}
                      className="text-left transition-colors hover:text-brand-pine"
                    >
                      {assignment.title}
                    </button>
                  </h2>

                  <p className="line-clamp-2 text-xs leading-relaxed text-text-umber">
                    {assignment.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-text-ash">
                    <span className="font-tabular inline-flex items-center gap-1.5">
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
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end lg:flex-row">
                  <button
                    type="button"
                    onClick={() => setDetailAssignmentId(assignment.id)}
                    className="rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormState({ open: true, mode: 'edit', assignment })
                    }
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-canvas-ivory px-3.5 py-2 text-xs font-semibold text-text-ink transition-colors hover:border-brand-pine/50 hover:text-brand-pine"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Assignment Details Modal */}
      <ModalShell
        isOpen={Boolean(detailAssignment)}
        onClose={() => setDetailAssignmentId(null)}
        title={detailAssignment?.title ?? 'Assignment Details'}
        subtitle={`${course.code} · ${course.title}`}
        maxWidthClass="max-w-[560px]"
        headerSlot={
          detailAssignment && (
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <SubmissionTypeBadge type={detailAssignment.submissionType} />
              <DeadlineStatusBadge dueDate={detailAssignment.dueDate} />
            </div>
          )
        }
        footer={
          detailAssignment && (
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDetailAssignmentId(null)}
                className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailAssignment
                  setDetailAssignmentId(null)
                  setFormState({ open: true, mode: 'edit', assignment: target })
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Assignment
              </button>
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
                Reference Links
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

      <CourseAssignmentModal
        isOpen={formState.open}
        mode={formState.mode}
        course={course}
        assignment={formState.assignment}
        onClose={() =>
          setFormState({ open: false, mode: 'create', assignment: null })
        }
        onSave={handleSaveAssignment}
      />
    </div>
  )
}
