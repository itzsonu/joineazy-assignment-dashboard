import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import {
  AssignmentRowCard,
  StudentEmptyState,
} from '@/components/student'
import { useAssignments, useAuth, useCourses, useGroups } from '@/hooks'
import { filterAndSortAssignments } from '@/utils/assignmentUtils'
import { ASSIGNMENT_STATUS, SORT_OPTIONS } from '@/utils/constants'

/**
 * Student Archive — reuses Assignment Listing primitives pre-filtered to Submitted coursework (v2.0 §2.1).
 */
export function StudentArchivePage() {
  const { currentUser } = useAuth()
  const { getAssignmentsForStudent } = useAssignments()
  const { courses } = useCourses()
  const { groups } = useGroups()
  const [query, setQuery] = useState('')

  const submittedAssignments = useMemo(() => {
    const all = getAssignmentsForStudent(currentUser?.id, groups, courses)
    return filterAndSortAssignments(all, {
      query,
      status: ASSIGNMENT_STATUS.SUBMITTED,
      sortBy: SORT_OPTIONS.DUE_DESC,
    })
  }, [getAssignmentsForStudent, currentUser?.id, groups, courses, query])

  const totalSubmitted = useMemo(
    () =>
      getAssignmentsForStudent(currentUser?.id, groups, courses).filter(
        (item) => item.status === ASSIGNMENT_STATUS.SUBMITTED,
      ).length,
    [getAssignmentsForStudent, currentUser?.id, groups, courses],
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="je-heading-editorial text-3xl leading-tight">Archive</h1>
        <p className="mt-1 text-sm text-text-umber">
          {totalSubmitted} completed{' '}
          {totalSubmitted === 1 ? 'submission' : 'submissions'} with locked
          receipts and reference links.
        </p>
      </header>

      {totalSubmitted === 0 ? (
        <StudentEmptyState
          mode="empty"
          title="No archived submissions yet"
          description="Once you confirm an assignment submission, its locked record and receipt will appear here."
        />
      ) : (
        <>
          <div className="relative w-full max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-ash"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search completed coursework..."
              aria-label="Search archived assignments"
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

          {submittedAssignments.length === 0 ? (
            <StudentEmptyState
              mode="no-results"
              onClearFilters={() => setQuery('')}
            />
          ) : (
            <div className="space-y-3">
              {submittedAssignments.map((assignment) => (
                <AssignmentRowCard key={assignment.id} assignment={assignment} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
