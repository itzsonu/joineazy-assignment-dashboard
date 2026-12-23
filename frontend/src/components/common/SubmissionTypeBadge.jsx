import { UserRound, Users } from 'lucide-react'
import { SUBMISSION_TYPES } from '@/utils/constants'

/**
 * Reusable Individual / Group submission type badge shared across
 * Student and Professor views.
 */
export function SubmissionTypeBadge({ type, className = '' }) {
  const isGroup = type === SUBMISSION_TYPES.GROUP
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        isGroup
          ? 'border-accent-terracotta-border bg-accent-terracotta-soft text-accent-terracotta-text'
          : 'border-brand-sage-border bg-brand-sage-soft text-brand-pine'
      } ${className}`}
    >
      {isGroup ? (
        <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <UserRound className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      {isGroup ? 'Group' : 'Individual'}
    </span>
  )
}
