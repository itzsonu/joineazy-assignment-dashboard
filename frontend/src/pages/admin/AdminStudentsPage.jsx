import { useMemo, useState } from 'react'
import { BellRing, Search, X } from 'lucide-react'
import { AdminEmptyState } from '@/components/admin'
import { Avatar } from '@/components/common'
import { useAssignments, useAuth, useCourses, useGroups, useNotifications, useToast } from '@/hooks'
import { computeStudentRosterStats } from '@/utils/adminUtils'

/**
 * Admin Students Overview (v2.0 §4.5):
 * Lists all 5 seeded students with their completion metrics calculated strictly
 * across the logged-in admin's own created assignments.
 */
export function AdminStudentsPage() {
  const { currentUser } = useAuth()
  const { students, submissionsByKey, getAssignmentsForAdmin } = useAssignments()
  const { courses } = useCourses()
  const { groups } = useGroups()
  const { sendNotifications } = useNotifications()
  const { showToast } = useToast()

  const [query, setQuery] = useState('')
  const [filterMode, setFilterMode] = useState('All') // 'All' | 'AtRisk' | 'Complete'

  const adminAssignments = useMemo(
    () => getAssignmentsForAdmin(currentUser?.id, groups, courses),
    [getAssignmentsForAdmin, currentUser?.id, groups, courses],
  )

  const rosterStats = useMemo(
    () =>
      computeStudentRosterStats(
        adminAssignments,
        students,
        submissionsByKey,
        Date.now(),
        groups,
        courses,
      ),
    [adminAssignments, students, submissionsByKey, groups, courses],
  )

  const averageCompletion = useMemo(() => {
    const withAssigned = rosterStats.filter((item) => item.assigned > 0)
    if (withAssigned.length === 0) return 0
    const sum = withAssigned.reduce((acc, item) => acc + item.percentage, 0)
    return (sum / withAssigned.length).toFixed(1)
  }, [rosterStats])

  const counts = useMemo(
    () => ({
      all: rosterStats.length,
      atRisk: rosterStats.filter((r) => r.overdue > 0).length,
      complete: rosterStats.filter((r) => r.assigned > 0 && r.percentage === 100)
        .length,
    }),
    [rosterStats],
  )

  const visibleRoster = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return rosterStats
      .filter((row) => {
        if (filterMode === 'AtRisk' && row.overdue === 0) return false
        if (filterMode === 'Complete' && !(row.assigned > 0 && row.percentage === 100)) {
          return false
        }
        if (!normalized) return true
        return (
          row.student.name.toLowerCase().includes(normalized) ||
          row.student.id.toLowerCase().includes(normalized) ||
          row.student.email.toLowerCase().includes(normalized)
        )
      })
      .sort((a, b) => b.percentage - a.percentage)
  }, [rosterStats, query, filterMode])

  function handleRemindStudent(row) {
    const detail =
      row.overdue > 0
        ? `You have ${row.overdue} overdue ${
            row.overdue === 1 ? 'assignment' : 'assignments'
          } assigned by ${currentUser?.name}.`
        : `You have ${row.pending} pending ${
            row.pending === 1 ? 'assignment' : 'assignments'
          } assigned by ${currentUser?.name}.`
    sendNotifications({
      recipientId: row.student.id,
      senderId: currentUser?.id,
      senderName: currentUser?.name,
      title:
        row.overdue > 0
          ? 'Overdue Coursework Reminder'
          : 'Coursework Reminder',
      message: detail,
    })
    showToast({
      variant: 'success',
      message: `Reminder sent to ${row.student.name}`,
    })
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="je-heading-editorial text-3xl leading-tight">
          Students Overview
        </h1>
        <p className="mt-1 text-sm text-text-umber">
          Fall 2026 · {students.length} Active Students · {averageCompletion}%
          average completion across your {adminAssignments.length}{' '}
          {adminAssignments.length === 1 ? 'assignment' : 'assignments'}
        </p>
      </header>

      {/* Search & Filter Pills */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-ash"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, ID, or email..."
            aria-label="Search students"
            className="w-full rounded-[8px] border border-border-sand bg-surface-white py-2 pr-8 pl-9 text-sm text-text-ink placeholder:text-text-ash"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-text-ash hover:text-text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'All', label: 'All', count: counts.all },
            { key: 'AtRisk', label: 'Overdue', count: counts.atRisk },
            { key: 'Complete', label: '100% Complete', count: counts.complete },
          ].map((pill) => {
            const active = filterMode === pill.key
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFilterMode(pill.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-brand-spruce bg-brand-spruce text-white'
                    : 'border-border-sand bg-surface-white text-text-umber hover:bg-canvas-ivory'
                }`}
              >
                {pill.label}
                <span
                  className={`font-tabular text-[11px] ${
                    active ? 'text-white/80' : 'text-text-ash'
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {visibleRoster.length === 0 ? (
        <AdminEmptyState
          variant="no-students"
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setFilterMode('All')
              }}
              className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="je-card hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-sand bg-canvas-ivory text-[11px] font-semibold tracking-[0.04em] text-text-ash uppercase">
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3 text-center">Assigned</th>
                  <th className="px-4 py-3 text-center">Submitted</th>
                  <th className="px-4 py-3 text-center">Pending</th>
                  <th className="px-4 py-3 text-center">Overdue</th>
                  <th className="px-4 py-3">Completion</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-sand">
                {visibleRoster.map((row) => (
                  <tr
                    key={row.student.id}
                    className="transition-colors hover:bg-canvas-ivory/60"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar user={row.student} size="md" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-text-ink">
                            <span className="je-snow-name truncate">
                              {row.student.name}
                            </span>
                          </p>
                          <p className="je-code text-[11px] text-text-ash">
                            {row.student.id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="font-tabular px-4 py-3.5 text-center text-xs font-semibold text-text-ink">
                      {row.assigned}
                    </td>
                    <td className="font-tabular px-4 py-3.5 text-center text-xs font-semibold text-status-submitted-text">
                      {row.submitted}
                    </td>
                    <td className="font-tabular px-4 py-3.5 text-center text-xs font-semibold text-status-pending-text">
                      {row.pending}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {row.overdue > 0 ? (
                        <span className="font-tabular inline-flex rounded-full border border-status-overdue-border bg-status-overdue-bg px-2.5 py-0.5 text-xs font-semibold text-status-overdue-text">
                          {row.overdue}
                        </span>
                      ) : (
                        <span className="font-tabular text-xs text-text-ash">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-surface-linen">
                          <div
                            className={`h-full rounded-full ${
                              row.percentage === 100
                                ? 'bg-status-submitted-dot'
                                : row.overdue > 0
                                  ? 'bg-accent-terracotta'
                                  : 'bg-brand-pine'
                            }`}
                            style={{ width: `${row.percentage}%` }}
                          />
                        </div>
                        <span className="font-tabular text-xs font-semibold text-text-ink">
                          {row.percentage}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {row.overdue > 0 || row.pending > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleRemindStudent(row)}
                          className="inline-flex items-center gap-1.5 rounded-[7px] border border-border-sand bg-surface-white px-3 py-1 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
                        >
                          <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                          Remind
                        </button>
                      ) : (
                        <span className="text-xs text-status-submitted-text">
                          Complete
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {visibleRoster.map((row) => (
              <div key={row.student.id} className="je-card space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Avatar user={row.student} size="md" />
                    <div>
                      <p className="text-sm font-semibold text-text-ink">
                        <span className="je-snow-name">{row.student.name}</span>
                      </p>
                      <p className="je-code text-[10px] text-text-ash">
                        {row.student.id}
                      </p>
                    </div>
                  </div>
                  <span className="font-tabular text-base font-bold text-text-ink">
                    {row.percentage}%
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-linen">
                  <div
                    className={`h-full rounded-full ${
                      row.percentage === 100
                        ? 'bg-status-submitted-dot'
                        : row.overdue > 0
                          ? 'bg-accent-terracotta'
                          : 'bg-brand-pine'
                    }`}
                    style={{ width: `${row.percentage}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-umber">
                  <span>
                    <strong className="font-tabular">{row.submitted}</strong>/{row.assigned}{' '}
                    Submitted
                  </span>
                  <span>
                    <strong className="font-tabular">{row.pending}</strong> Pending
                  </span>
                  <span className={row.overdue > 0 ? 'font-semibold text-status-overdue-text' : ''}>
                    <strong className="font-tabular">{row.overdue}</strong> Overdue
                  </span>
                </div>

                <div className="border-t border-border-sand pt-2.5">
                  {row.overdue > 0 || row.pending > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleRemindStudent(row)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-[7px] border border-border-sand bg-surface-white px-3 py-1.5 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
                    >
                      <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                      Remind
                    </button>
                  ) : (
                    <p className="text-center text-xs font-medium text-status-submitted-text">
                      All assigned coursework complete
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
