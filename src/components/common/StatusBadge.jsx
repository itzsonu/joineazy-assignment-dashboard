import { ASSIGNMENT_STATUS } from '@/utils/constants'

const STATUS_STYLE_MAP = {
  [ASSIGNMENT_STATUS.SUBMITTED]: {
    pill: 'bg-status-submitted-bg text-status-submitted-text border-status-submitted-border',
    dot: 'bg-status-submitted-dot',
  },
  [ASSIGNMENT_STATUS.PENDING]: {
    pill: 'bg-status-pending-bg text-status-pending-text border-status-pending-border',
    dot: 'bg-status-pending-dot',
  },
  [ASSIGNMENT_STATUS.OVERDUE]: {
    pill: 'bg-status-overdue-bg text-status-overdue-text border-status-overdue-border',
    dot: 'bg-status-overdue-dot',
  },
}

/**
 * Canonical semantic status pill with 6px dot indicator (v2.0 §1.4).
 * Exact labels: Submitted | Pending | Overdue (never "Done").
 */
export function StatusBadge({ status, suffix = '', className = '' }) {
  const styles = STATUS_STYLE_MAP[status] ?? STATUS_STYLE_MAP[ASSIGNMENT_STATUS.PENDING]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${styles.pill} ${className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`} />
      {status}
      {suffix ? ` ${suffix}` : ''}
    </span>
  )
}
