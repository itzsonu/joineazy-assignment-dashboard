import { Link } from 'react-router-dom'
import { ArrowRight, Calendar } from 'lucide-react'
import { DriveLinkPill, StatusBadge } from '@/components/common'
import {
  formatDueDate,
  getRelativeDeadline,
} from '@/utils/assignmentUtils'
import { ASSIGNMENT_STATUS, getStudentDetailRoute } from '@/utils/constants'

/**
 * Reusable assignment row/card for Student Listing and Archive views.
 */
export function AssignmentRowCard({ assignment }) {
  const isOverdue = assignment.status === ASSIGNMENT_STATUS.OVERDUE
  const relativeText = getRelativeDeadline(assignment.dueDate, assignment.status)

  return (
    <Link
      to={getStudentDetailRoute(assignment.id)}
      className={`group flex flex-col gap-3 rounded-[12px] border bg-surface-white px-4 py-4 transition-colors sm:px-5 lg:flex-row lg:items-center lg:justify-between ${
        isOverdue
          ? 'border-status-overdue-border hover:border-status-overdue-dot/70'
          : 'border-border-sand hover:border-brand-pine/45'
      }`}
    >
      {/* Left: Code + Title + Instructor + Description */}
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <span className="je-code mt-0.5 inline-flex shrink-0 items-center rounded-[6px] border border-border-sand bg-canvas-ivory px-2 py-1 text-[11px] font-medium text-text-ink">
          {assignment.courseCode}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-text-ink transition-colors group-hover:text-brand-pine">
              {assignment.title}
            </h3>
            <StatusBadge
              status={assignment.status}
              className="lg:hidden"
            />
          </div>
          <p className="mt-0.5 text-xs text-text-umber">
            {assignment.instructorName}
          </p>
          <p className="mt-1.5 line-clamp-1 text-xs text-text-ash">
            {assignment.description}
          </p>
        </div>
      </div>

      {/* Right: Metadata Strip */}
      <div className="flex flex-wrap items-center gap-2.5 pl-0 sm:gap-3 lg:shrink-0 lg:justify-end">
        <div
          className={`inline-flex items-center gap-1.5 text-xs whitespace-nowrap ${
            isOverdue
              ? 'font-medium text-status-overdue-text'
              : 'text-text-umber'
          }`}
        >
          <Calendar className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
          <span>Due {formatDueDate(assignment.dueDate)}</span>
          {relativeText && assignment.status !== ASSIGNMENT_STATUS.SUBMITTED && (
            <span className="hidden text-[11px] opacity-80 xl:inline">
              ({relativeText})
            </span>
          )}
        </div>

        <DriveLinkPill count={assignment.driveLinks.length} />

        <StatusBadge status={assignment.status} className="hidden lg:inline-flex" />

        <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-brand-pine transition-transform group-hover:translate-x-0.5 lg:ml-1">
          View
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
