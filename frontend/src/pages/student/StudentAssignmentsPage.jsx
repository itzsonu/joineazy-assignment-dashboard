import { useMemo, useState } from 'react'
import { ArrowUpDown, Search, X } from 'lucide-react'
import {
  AssignmentRowCard,
  StudentEmptyState,
} from '@/components/student'
import { useAssignments, useAuth, useCourses, useGroups } from '@/hooks'
import {
  computeProgressStats,
  filterAndSortAssignments,
} from '@/utils/assignmentUtils'
import { ASSIGNMENT_STATUS, SORT_OPTIONS } from '@/utils/constants'

export function StudentAssignmentsPage() {
  const { currentUser } = useAuth()
  const { getAssignmentsForStudent } = useAssignments()
  const { courses } = useCourses()
  const { groups } = useGroups()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState(SORT_OPTIONS.DUE_ASC)

  const studentAssignments = useMemo(
    () => getAssignmentsForStudent(currentUser?.id, groups, courses),
    [getAssignmentsForStudent, currentUser?.id, groups, courses],
  )

  const stats = useMemo(
    () => computeProgressStats(studentAssignments),
    [studentAssignments],
  )

  const visibleAssignments = useMemo(
    () =>
      filterAndSortAssignments(studentAssignments, {
        query,
        status: statusFilter,
        sortBy,
      }),
    [studentAssignments, query, statusFilter, sortBy],
  )

  // Always keep zero-count pills visible for consistent UX (v2.0 §3 & §6.1).
  const filterPills = [
    { key: 'All', label: 'All', count: stats.total },
    { key: ASSIGNMENT_STATUS.PENDING, label: 'Pending', count: stats.pending },
    {
      key: ASSIGNMENT_STATUS.SUBMITTED,
      label: 'Submitted',
      count: stats.submitted,
    },
    { key: ASSIGNMENT_STATUS.OVERDUE, label: 'Overdue', count: stats.overdue },
  ]

  function handleClearFilters() {
    setQuery('')
    setStatusFilter('All')
    setSortBy(SORT_OPTIONS.DUE_ASC)
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="je-heading-editorial text-3xl leading-tight">
          My Assignments
        </h1>
        <p className="mt-1 text-sm text-text-umber">
          {stats.total} active {stats.total === 1 ? 'assignment' : 'assignments'} ·{' '}
          {stats.submitted} submitted · {stats.pending} pending
          {stats.overdue > 0 ? ` · ${stats.overdue} overdue` : ''}
        </p>
      </header>

      {studentAssignments.length === 0 ? (
        <StudentEmptyState mode="empty" />
      ) : (
        <>
          {/* Search, Status Filter Pills & Sort Controls */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-ash"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by title, code, or professor..."
                aria-label="Search assignments"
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

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Filter assignments by status"
              >
                {filterPills.map((pill) => {
                  const isActive = statusFilter === pill.key
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setStatusFilter(pill.key)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-brand-pine bg-brand-pine text-white'
                          : 'border-border-sand bg-surface-white text-text-umber hover:bg-canvas-ivory hover:text-text-ink'
                      }`}
                    >
                      <span>{pill.label}</span>
                      <span
                        className={`font-tabular text-[11px] ${
                          isActive ? 'text-white/80' : 'text-text-ash'
                        }`}
                      >
                        {pill.count}
                      </span>
                    </button>
                  )
                })}
              </div>

              <label className="relative inline-flex items-center">
                <ArrowUpDown
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-text-ash"
                  aria-hidden="true"
                />
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  aria-label="Sort assignments"
                  className="rounded-[8px] border border-border-sand bg-surface-white py-1.5 pr-3 pl-8 text-xs font-medium text-text-ink"
                >
                  <option value={SORT_OPTIONS.DUE_ASC}>Due Date: Soonest</option>
                  <option value={SORT_OPTIONS.DUE_DESC}>Due Date: Latest</option>
                  <option value={SORT_OPTIONS.CODE_ASC}>Course Code: A–Z</option>
                </select>
              </label>
            </div>
          </div>

          {visibleAssignments.length === 0 ? (
            <StudentEmptyState
              mode="no-results"
              onClearFilters={handleClearFilters}
            />
          ) : (
            <div className="space-y-3">
              {visibleAssignments.map((assignment) => (
                <AssignmentRowCard key={assignment.id} assignment={assignment} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
