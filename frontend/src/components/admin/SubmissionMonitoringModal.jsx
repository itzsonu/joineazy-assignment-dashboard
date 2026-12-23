import { useState } from 'react'
import { Calendar, CheckCircle2, Clock3, Crown } from 'lucide-react'
import { ModalShell, SubmissionTypeBadge } from '@/components/common'
import { formatDueDateTime, formatTimestamp } from '@/utils/assignmentUtils'
import { SUBMISSION_TYPES } from '@/utils/constants'

/**
 * Professor submission monitoring drill-down modal for both Individual and Group assignments.
 * Displays Submitted/Total, Pending count, progress bar, and detailed lists.
 */
export function SubmissionMonitoringModal({
  isOpen,
  assignment,
  monitoring,
  courseLabel = '',
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('all') // 'all' | 'submitted' | 'pending'

  if (!assignment || !monitoring) return null

  const isGroup = monitoring.mode === SUBMISSION_TYPES.GROUP
  const unitLabel = isGroup
    ? monitoring.total === 1
      ? 'unit'
      : 'units'
    : monitoring.total === 1
      ? 'student'
      : 'students'

  const showSubmitted = activeTab === 'all' || activeTab === 'submitted'
  const showPending = activeTab === 'all' || activeTab === 'pending'

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => {
        setActiveTab('all')
        onClose()
      }}
      title={`Submission Progress · ${assignment.title}`}
      subtitle={`${courseLabel ? `${courseLabel} · ` : ''}Due ${formatDueDateTime(
        assignment.dueDate,
      )}`}
      maxWidthClass="max-w-[640px]"
      headerSlot={
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <SubmissionTypeBadge type={monitoring.mode} />
        </div>
      }
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setActiveTab('all')
              onClose()
            }}
            className="rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
          >
            Close
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Summary Progress Panel */}
        <div className="space-y-3 rounded-[10px] border border-border-sand bg-canvas-ivory p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-text-ink">
              <span className="font-tabular">
                {monitoring.submittedCount} / {monitoring.total}
              </span>{' '}
              {unitLabel} submitted
            </span>
            <span className="font-tabular text-sm font-bold text-text-ink">
              {monitoring.percentage}%
            </span>
          </div>

          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-surface-linen"
            role="progressbar"
            aria-valuenow={monitoring.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Assignment submission progress"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${monitoring.percentage === 100 && monitoring.total > 0
                ? 'bg-status-submitted-dot'
                : 'bg-brand-pine'
                }`}
              style={{ width: `${monitoring.percentage}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-4 text-[11px] font-medium text-text-umber">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-status-submitted-dot" />
              Submitted: <strong className="font-tabular text-text-ink">{monitoring.submittedCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-status-pending-dot" />
              Pending: <strong className="font-tabular text-text-ink">{monitoring.pendingCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              Total expected:{' '}
              <strong className="font-tabular text-text-ink">{monitoring.total}</strong>
            </span>
            {isGroup && (
              <span className="inline-flex items-center gap-1.5 text-text-ash">
                Students:{' '}
                <strong className="font-tabular text-text-ink">
                  {monitoring.studentSubmittedCount}/{monitoring.studentTotal}
                </strong>{' '}
                ({monitoring.groupCount} {monitoring.groupCount === 1 ? 'group' : 'groups'} ·{' '}
                {monitoring.ungroupedCount} ungrouped)
              </span>
            )}
          </div>
        </div>

        {monitoring.total === 0 ? (
          <div className="rounded-[10px] border border-dashed border-border-sand bg-surface-white px-4 py-8 text-center">
            <p className="text-sm font-semibold text-text-ink">
              {isGroup ? 'No eligible groups yet' : 'No assigned students yet'}
            </p>
            <p className="mt-1 text-xs text-text-umber">
              {isGroup
                ? 'Once assigned students create or join a group in this course, group progress will appear here.'
                : 'Enroll and assign students to this assignment to track submission progress.'}
            </p>
          </div>
        ) : (
          <>
            {/* Filter Tabs */}
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Filter submission lists"
            >
              {[
                { key: 'all', label: 'All', count: monitoring.total },
                {
                  key: 'submitted',
                  label: 'Submitted',
                  count: monitoring.submittedCount,
                },
                {
                  key: 'pending',
                  label: 'Pending',
                  count: monitoring.pendingCount,
                },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${activeTab === tab.key
                    ? 'border-brand-spruce bg-brand-spruce text-white'
                    : 'border-border-sand bg-surface-white text-text-umber hover:bg-canvas-ivory'
                    }`}
                >
                  {tab.label}
                  <span
                    className={`font-tabular text-[11px] ${activeTab === tab.key ? 'text-white/80' : 'text-text-ash'
                      }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Submitted List */}
            {showSubmitted && (
              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-status-submitted-text uppercase">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Submitted {isGroup ? 'Groups' : 'Students'} ({monitoring.submittedCount})
                </h3>

                {monitoring.submitted.length === 0 ? (
                  <p className="rounded-[8px] border border-border-sand bg-surface-white px-3.5 py-3 text-xs text-text-ash">
                    No {isGroup ? 'group acknowledgements' : 'submissions'} recorded yet.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {monitoring.submitted.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-[10px] border border-status-submitted-border bg-surface-white px-3.5 py-3 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 break-words">
                            <p className="font-semibold break-words text-text-ink">
                              {isGroup ? entry.name : <span className="je-snow-name">{entry.name}</span>}
                            </p>
                            {isGroup && (
                              <>
                                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-accent-terracotta-text">
                                  <Crown className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  Leader:{' '}
                                  <span className="je-snow-name font-medium">
                                    {entry.leaderName}
                                  </span>
                                </p>
                                <p className="mt-0.5 break-words text-[11px] text-text-ash">
                                  Members:{' '}
                                  {entry.memberNames.map((memberName, idx) => (
                                    <span key={`${entry.id}-${memberName}-${idx}`}>
                                      {idx > 0 ? ', ' : ''}
                                      <span className="je-snow-name">{memberName}</span>
                                    </span>
                                  ))}
                                </p>
                              </>
                            )}
                            <p className="font-tabular mt-1 text-[11px] text-text-umber">
                              {isGroup ? 'Acknowledged' : 'Submitted'}{' '}
                              {formatTimestamp(entry.submittedAt)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="rounded-full border border-status-submitted-border bg-status-submitted-bg px-2.5 py-0.5 text-[10px] font-semibold text-status-submitted-text">
                              Submitted
                            </span>
                            {entry.isLate ? (
                              <span className="rounded-full border border-status-overdue-border bg-status-overdue-bg px-2 py-0.5 text-[10px] font-semibold text-status-overdue-text">
                                Late
                              </span>
                            ) : (
                              <span className="rounded-full border border-brand-sage-border bg-brand-sage-soft px-2 py-0.5 text-[10px] font-semibold text-brand-pine">
                                On-time
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* Pending List */}
            {showPending && (
              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-status-pending-text uppercase">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Pending {isGroup ? 'Groups & Ungrouped Students' : 'Students'} ({monitoring.pendingCount})
                </h3>

                {monitoring.pending.length === 0 ? (
                  <p className="rounded-[8px] border border-status-submitted-border bg-status-submitted-bg px-3.5 py-3 text-xs text-status-submitted-text">
                    All eligible {unitLabel} have submitted!
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {monitoring.pending.map((entry) => {
                      const isUngrouped = entry.entryType === 'ungrouped'
                      return (
                        <li
                          key={entry.id}
                          className={`rounded-[10px] border px-3.5 py-3 text-xs ${isUngrouped
                            ? 'border-accent-terracotta-border bg-accent-terracotta-soft/50'
                            : entry.isOverdue
                              ? 'border-status-overdue-border bg-surface-white'
                              : 'border-border-sand bg-surface-white'
                            }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 break-words">
                              <p className="font-semibold break-words text-text-ink">
                                {!isGroup || isUngrouped ? (
                                  <span className="je-snow-name">{entry.name}</span>
                                ) : (
                                  entry.name
                                )}
                                {isUngrouped && entry.studentId && (
                                  <span className="je-code ml-2 rounded-[4px] border border-border-sand bg-surface-white px-1.5 py-0.5 text-[10px] font-medium text-text-umber">
                                    {entry.studentId}
                                  </span>
                                )}
                              </p>
                              {isUngrouped ? (
                                <p className="mt-1 text-[11px] font-medium text-accent-terracotta-text">
                                  Not in a group – pending group formation
                                </p>
                              ) : isGroup ? (
                                <>
                                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-accent-terracotta-text">
                                    <Crown className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    Leader:{' '}
                                    <span className="je-snow-name font-medium">
                                      {entry.leaderName}
                                    </span>
                                  </p>
                                  <p className="mt-0.5 break-words text-[11px] text-text-ash">
                                    Members:{' '}
                                    {entry.memberNames.map((memberName, idx) => (
                                      <span key={`${entry.id}-${memberName}-${idx}`}>
                                        {idx > 0 ? ', ' : ''}
                                        <span className="je-snow-name">{memberName}</span>
                                      </span>
                                    ))}
                                  </p>
                                  <p className="mt-1 text-[11px] text-text-umber">
                                    Pending acknowledgement
                                  </p>
                                </>
                              ) : (
                                <p className="font-tabular mt-1 inline-flex items-center gap-1 text-[11px] text-text-umber">
                                  <Calendar className="h-3 w-3" aria-hidden="true" />
                                  Deadline: {formatDueDateTime(entry.deadline)}
                                </p>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="rounded-full border border-status-pending-border bg-status-pending-bg px-2.5 py-0.5 text-[10px] font-semibold text-status-pending-text">
                                Pending
                              </span>
                              {entry.isOverdue && (
                                <span className="rounded-full border border-status-overdue-border bg-status-overdue-bg px-2 py-0.5 text-[10px] font-semibold text-status-overdue-text">
                                  Late
                                </span>
                              )}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </ModalShell>
  )
}
