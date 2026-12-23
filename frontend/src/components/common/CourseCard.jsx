import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Calendar, UserRound, Users } from 'lucide-react'

/**
 * Reusable Course Card styled with the canonical Editorial Academic Clarity system.
 * When `to` is provided, renders as an accessible clickable card link.
 */
export function CourseCard({ course, variant = 'student', to = null }) {
  const isProfessor = variant === 'professor'
  const enrolledCount = course.enrolledStudentIds?.length ?? 0

  const cardBody = (
    <>
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="je-code inline-flex items-center rounded-[6px] border border-border-sand bg-canvas-ivory px-2 py-0.5 text-[11px] font-medium text-text-ink">
            {course.code}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-brand-sage-border bg-brand-sage-soft px-2 py-0.5 text-[10px] font-semibold text-brand-pine">
            <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
            {course.term}
          </span>
        </div>

        <h3 className="min-w-0 text-sm leading-snug font-semibold break-words text-text-ink group-hover:text-brand-pine">
          {course.title}
        </h3>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-sand pt-3 text-xs text-text-umber">
        {isProfessor ? (
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-text-ash" aria-hidden="true" />
            <span className="font-tabular font-medium text-text-ink">
              {enrolledCount}
            </span>{' '}
            {enrolledCount === 1 ? 'student enrolled' : 'students enrolled'}
          </span>
        ) : (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <UserRound
              className="h-3.5 w-3.5 shrink-0 text-text-ash"
              aria-hidden="true"
            />
            <span className="je-snow-name truncate">{course.instructorName}</span>
          </span>
        )}

        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-pine">
          {to ? (
            <>
              Open
              <ArrowRight
                className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </>
          ) : (
            <>
              <BookOpen className="h-3 w-3" aria-hidden="true" />
              {isProfessor ? 'Teaching' : 'Enrolled'}
            </>
          )}
        </span>
      </div>
    </>
  )

  if (to) {
    return (
      <Link
        to={to}
        className="je-card group flex h-full min-w-0 flex-col justify-between gap-4 p-5 transition-colors hover:border-brand-pine/55 focus-visible:border-brand-pine"
      >
        {cardBody}
      </Link>
    )
  }

  return (
    <article className="je-card group flex h-full min-w-0 flex-col justify-between gap-4 p-5 transition-colors hover:border-brand-pine/45">
      {cardBody}
    </article>
  )
}
