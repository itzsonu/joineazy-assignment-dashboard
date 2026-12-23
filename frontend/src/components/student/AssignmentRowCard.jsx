import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, ExternalLink } from 'lucide-react'
import { GoogleDriveIcon, OneDriveIcon } from '@/assets/icons'
import { DriveLinkPill, StatusBadge } from '@/components/common'
import {
  formatDueDate,
  formatTimestamp,
  getRelativeDeadline,
  isValidGoogleDriveUrl,
  isValidOneDriveUrl,
} from '@/utils/assignmentUtils'
import {
  ASSIGNMENT_STATUS,
  SUBMISSION_TYPES,
  getStudentDetailRoute,
} from '@/utils/constants'

/**
 * Reusable assignment row/card for Student Listing and Archive views.
 */
export function AssignmentRowCard({ assignment }) {
  const isOverdue = assignment.status === ASSIGNMENT_STATUS.OVERDUE
  const relativeText = getRelativeDeadline(assignment.dueDate, assignment.status)
  const driveLinks = Array.isArray(assignment.driveLinks) ? assignment.driveLinks : []
  const hasOneDrive = isValidOneDriveUrl(assignment.oneDriveLink)

  return (
    <div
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
            <h3 className="text-sm font-semibold text-text-ink">
              <Link
                to={getStudentDetailRoute(assignment.id)}
                className="transition-colors hover:text-brand-pine"
              >
                {assignment.title}
              </Link>
            </h3>
            <StatusBadge
              status={assignment.status}
              className="lg:hidden"
            />
          </div>
          <p className="mt-0.5 text-xs text-text-umber">
            <span className="je-snow-name">{assignment.instructorName}</span>
          </p>
          <p className="mt-1.5 line-clamp-1 text-xs text-text-ash">
            {assignment.description}
          </p>
          {assignment.submissionType === SUBMISSION_TYPES.GROUP &&
            assignment.submission &&
            assignment.acknowledgedByName && (
              <p className="mt-1 text-[11px] font-medium text-status-submitted-text">
                Acknowledged by{' '}
                <span className="je-snow-name font-semibold">
                  {assignment.acknowledgedByName}
                </span>{' '}
                on{' '}
                <span className="font-tabular">
                  {formatTimestamp(assignment.submission.submittedAt)}
                </span>
              </p>
            )}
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

        <div className="flex max-w-full flex-wrap items-center gap-1.5">
          {hasOneDrive && (
            <a
              href={assignment.oneDriveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-border-sand bg-canvas-ivory px-2 py-0.5 text-[10px] font-medium text-text-umber hover:border-brand-pine/50 hover:text-brand-pine"
            >
              <OneDriveIcon className="h-3 w-3 shrink-0" />
              OneDrive
              <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            </a>
          )}
          {driveLinks.length > 0 ? (
            driveLinks.map((link, index) => {
              const isPendingOneDrive = link.placeholderProvider === 'onedrive'
              const isDemo =
                link.isDemoPlaceholder ||
                (!isPendingOneDrive && !isValidGoogleDriveUrl(link.url))
              return isDemo ? (
                <span
                  key={link.id ?? `${link.label}-${link.url ?? 'demo'}-${index}`}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-border-sand bg-canvas-ivory px-2 py-0.5 text-[10px] text-text-ash"
                >
                  {isPendingOneDrive ? (
                    <OneDriveIcon className="h-3 w-3 shrink-0 opacity-75" />
                  ) : (
                    <GoogleDriveIcon className="h-3 w-3 shrink-0 opacity-75" />
                  )}
                  {isPendingOneDrive
                    ? `${link.label} · Pending link`
                    : `${link.label} · Demo`}
                </span>
              ) : (
                <a
                  key={link.id ?? `${link.label}-${link.url}-${index}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-border-sand bg-canvas-ivory px-2 py-0.5 text-[10px] font-medium text-text-umber hover:border-brand-pine/50 hover:text-brand-pine"
                >
                  <GoogleDriveIcon className="h-3 w-3 shrink-0" />
                  {link.label}
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                </a>
              )
            })
          ) : !hasOneDrive ? (
            <DriveLinkPill assignment={assignment} />
          ) : null}
        </div>

        <StatusBadge status={assignment.status} className="hidden lg:inline-flex" />

        <Link
          to={getStudentDetailRoute(assignment.id)}
          className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-brand-pine transition-transform group-hover:translate-x-0.5 lg:ml-1"
        >
          View
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
