import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpDown,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  AdminEmptyState,
  AssignmentFormDrawer,
  DeleteAssignmentModal,
} from '@/components/admin'
import { useAssignments, useAuth, useCourses, useGroups, useNotifications, useToast } from '@/hooks'
import { formatDueDate } from '@/utils/assignmentUtils'
import {
  buildAssignmentCreatedNotifications,
  buildAssignmentUpdatedNotifications,
} from '@/utils/notificationUtils'
import { ASSIGNMENT_TARGETS, SORT_OPTIONS, getAdminMonitoringRoute } from '@/utils/constants'

export function AdminAssignmentsPage() {
  const { currentUser } = useAuth()
  const {
    students,
    submissionsByKey,
    getAssignmentsForAdmin,
    createAssignment,
    updateAssignment,
    deleteAssignment,
  } = useAssignments()
  const { courses, getCoursesForProfessor } = useCourses()
  const { groups } = useGroups()
  const { sendNotifications } = useNotifications()
  const { showToast } = useToast()

  const [query, setQuery] = useState('')
  const [cohortFilter, setCohortFilter] = useState('All') // 'All' | 'AllStudents' | 'Selected'
  const [sortBy, setSortBy] = useState(SORT_OPTIONS.DUE_ASC)

  const [drawerState, setDrawerState] = useState({
    open: false,
    mode: 'create',
    assignment: null,
  })
  const [deleteTarget, setDeleteTarget] = useState(null)

  // Strictly scoped to logged-in admin creator.
  const adminAssignments = useMemo(
    () => getAssignmentsForAdmin(currentUser?.id, groups, courses),
    [getAssignmentsForAdmin, currentUser?.id, groups, courses],
  )

  const visibleAssignments = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    const filtered = adminAssignments.filter((item) => {
      const isAllCohort = item.assignmentTarget === ASSIGNMENT_TARGETS.ALL
      if (cohortFilter === 'AllStudents' && !isAllCohort) return false
      if (cohortFilter === 'Selected' && isAllCohort) return false
      if (!normalized) return true
      return (
        item.title.toLowerCase().includes(normalized) ||
        item.courseCode.toLowerCase().includes(normalized) ||
        item.description.toLowerCase().includes(normalized)
      )
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === SORT_OPTIONS.DUE_DESC) {
        return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()
      }
      if (sortBy === SORT_OPTIONS.CODE_ASC) {
        return a.courseCode.localeCompare(b.courseCode)
      }
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    })
  }, [adminAssignments, query, cohortFilter, sortBy])

  function handleSave(payload) {
    if (drawerState.mode === 'edit' && drawerState.assignment) {
      const previousAssignment = drawerState.assignment
      const result = updateAssignment({
        assignmentId: previousAssignment.id,
        adminId: currentUser.id,
        payload,
      })
      if (result.ok) {
        const updateEntries = buildAssignmentUpdatedNotifications({
          previousAssignment,
          updatedAssignment: result.assignment,
          sender: currentUser,
          courses,
        })
        if (updateEntries.length > 0) sendNotifications(updateEntries)

        showToast({
          variant: 'success',
          message:
            updateEntries.length > 0
              ? `Updated ${result.assignment.courseCode} and notified ${updateEntries.length} assigned ${updateEntries.length === 1 ? 'student' : 'students'}`
              : `Updated ${result.assignment.courseCode} — existing submissions preserved`,
        })
      }
      return result
    }

    const code = String(payload.courseCode ?? '').trim().toUpperCase()
    const matchedCourse = getCoursesForProfessor(currentUser?.id).find(
      (c) => c.code === code,
    )
    const result = createAssignment({
      adminId: currentUser.id,
      payload: matchedCourse ? { ...payload, courseId: matchedCourse.id } : payload,
    })
    if (result.ok) {
      const createdEntries = buildAssignmentCreatedNotifications({
        assignment: result.assignment,
        sender: currentUser,
        courses,
      })
      if (createdEntries.length > 0) sendNotifications(createdEntries)

      const count = result.assignment.assignedStudentIds.length
      const audience =
        result.assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
          ? `all ${count} students`
          : `${count} selected ${count === 1 ? 'student' : 'students'}`
      showToast({
        variant: 'success',
        message: `Published ${result.assignment.courseCode} to ${audience}`,
      })
    }
    return result
  }

  function handleConfirmDelete(assignment) {
    const result = deleteAssignment({
      assignmentId: assignment.id,
      adminId: currentUser.id,
    })
    if (result.ok) {
      showToast({
        variant: 'success',
        message: `Deleted ${assignment.courseCode} (${result.removedSubmissions} submission records removed)`,
      })
    } else {
      showToast({
        variant: 'error',
        message: result.error || 'Could not delete assignment.',
      })
    }
  }

  function handleClearFilters() {
    setQuery('')
    setCohortFilter('All')
    setSortBy(SORT_OPTIONS.DUE_ASC)
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="je-heading-editorial text-3xl leading-tight">
            Assignments
          </h1>
          <p className="mt-1 text-sm text-text-umber">
            {adminAssignments.length}{' '}
            {adminAssignments.length === 1 ? 'assignment' : 'assignments'} created
            by{' '}
            <span className="je-snow-name font-medium text-text-ink">
              {currentUser?.name}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setDrawerState({ open: true, mode: 'create', assignment: null })
          }
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Assignment
        </button>
      </header>

      {adminAssignments.length === 0 ? (
        <AdminEmptyState
          variant="no-assignments"
          action={
            <button
              type="button"
              onClick={() =>
                setDrawerState({ open: true, mode: 'create', assignment: null })
              }
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create First Assignment
            </button>
          }
        />
      ) : (
        <>
          {/* Toolbar */}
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
                placeholder="Search assignments..."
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
                className="inline-flex rounded-full border border-border-sand bg-surface-white p-0.5"
                role="tablist"
                aria-label="Filter by cohort size"
              >
                {[
                  { key: 'All', label: 'All' },
                  { key: 'AllStudents', label: 'All Students' },
                  { key: 'Selected', label: 'Selected' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={cohortFilter === tab.key}
                    onClick={() => setCohortFilter(tab.key)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      cohortFilter === tab.key
                        ? 'bg-brand-spruce text-white'
                        : 'text-text-umber hover:text-text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <label className="relative inline-flex items-center">
                <ArrowUpDown
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-text-ash"
                  aria-hidden="true"
                />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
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
            <AdminEmptyState
              variant="no-results"
              action={
                <button
                  type="button"
                  onClick={handleClearFilters}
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
                      <th className="px-5 py-3">Course</th>
                      <th className="px-4 py-3">Assignment</th>
                      <th className="px-4 py-3">Cohort</th>
                      <th className="px-4 py-3">Due</th>
                      <th className="px-4 py-3">Completion</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-sand">
                    {visibleAssignments.map((assignment) => {
                      const isAllCohort =
                        assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
                      return (
                        <tr
                          key={assignment.id}
                          className="transition-colors hover:bg-canvas-ivory/70"
                        >
                          <td className="px-5 py-3.5">
                            <span className="je-code rounded-[5px] border border-border-sand bg-canvas-ivory px-2 py-0.5 text-[11px] font-medium text-text-ink">
                              {assignment.courseCode}
                            </span>
                          </td>
                          <td className="max-w-[260px] px-4 py-3.5">
                            <Link
                              to={getAdminMonitoringRoute(assignment.id)}
                              className="font-semibold text-text-ink hover:text-brand-pine"
                            >
                              {assignment.title}
                            </Link>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                                isAllCohort
                                  ? 'border-status-neutral-border bg-status-neutral-bg text-status-neutral-text'
                                  : 'border-accent-terracotta-border bg-accent-terracotta-soft text-accent-terracotta-text'
                              }`}
                            >
                              {isAllCohort
                                ? `All ${assignment.assignedCount}`
                                : `${assignment.assignedCount} Selected`}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs whitespace-nowrap text-text-umber">
                            {formatDueDate(assignment.dueDate)}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-surface-linen">
                                <div
                                  className={`h-full rounded-full ${
                                    assignment.completionPercentage === 100
                                      ? 'bg-status-submitted-dot'
                                      : assignment.overdueCount > 0
                                        ? 'bg-accent-terracotta'
                                        : 'bg-brand-pine'
                                  }`}
                                  style={{
                                    width: `${assignment.completionPercentage}%`,
                                  }}
                                />
                              </div>
                              <span className="font-tabular text-xs font-medium whitespace-nowrap text-text-ink">
                                {assignment.submissionType === 'group' ? (
                                  <>
                                    {assignment.submissionUnitSubmitted}/
                                    {assignment.submissionUnitTotal}{' '}
                                    <span className="text-text-ash">
                                      units ({assignment.completionPercentage}%)
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    {assignment.submittedCount}/{assignment.assignedCount}{' '}
                                    <span className="text-text-ash">
                                      ({assignment.completionPercentage}%)
                                    </span>
                                  </>
                                )}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                to={getAdminMonitoringRoute(assignment.id)}
                                title="Monitor submissions"
                                aria-label={`Monitor ${assignment.courseCode}`}
                                className="flex h-8 w-8 items-center justify-center rounded-[7px] text-text-umber transition-colors hover:bg-canvas-ivory hover:text-brand-pine"
                              >
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              </Link>
                              <button
                                type="button"
                                title="Edit assignment"
                                aria-label={`Edit ${assignment.courseCode}`}
                                onClick={() =>
                                  setDrawerState({
                                    open: true,
                                    mode: 'edit',
                                    assignment,
                                  })
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-[7px] text-text-umber transition-colors hover:bg-canvas-ivory hover:text-text-ink"
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                title="Delete assignment"
                                aria-label={`Delete ${assignment.courseCode}`}
                                onClick={() => setDeleteTarget(assignment)}
                                className="flex h-8 w-8 items-center justify-center rounded-[7px] text-text-umber transition-colors hover:bg-status-overdue-bg hover:text-status-overdue-text"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards (≤767px) */}
              <div className="space-y-3 md:hidden">
                {visibleAssignments.map((assignment) => {
                  const isAllCohort =
                    assignment.assignmentTarget === ASSIGNMENT_TARGETS.ALL
                  return (
                    <div key={assignment.id} className="je-card space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="je-code rounded-[5px] border border-border-sand bg-canvas-ivory px-1.5 py-0.5 text-[10px] font-medium text-text-ink">
                              {assignment.courseCode}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                isAllCohort
                                  ? 'border-status-neutral-border bg-status-neutral-bg text-status-neutral-text'
                                  : 'border-accent-terracotta-border bg-accent-terracotta-soft text-accent-terracotta-text'
                              }`}
                            >
                              {isAllCohort
                                ? `All ${assignment.assignedCount}`
                                : `${assignment.assignedCount} Selected`}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-semibold text-text-ink">
                            {assignment.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-text-ash">
                            Due {formatDueDate(assignment.dueDate)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-linen">
                          <div
                            className={`h-full rounded-full ${
                              assignment.completionPercentage === 100
                                ? 'bg-status-submitted-dot'
                                : assignment.overdueCount > 0
                                  ? 'bg-accent-terracotta'
                                  : 'bg-brand-pine'
                            }`}
                            style={{ width: `${assignment.completionPercentage}%` }}
                          />
                        </div>
                        <span className="font-tabular shrink-0 text-xs font-semibold text-text-ink">
                          {assignment.submissionType === 'group'
                            ? `${assignment.submissionUnitSubmitted}/${assignment.submissionUnitTotal} units (${assignment.completionPercentage}%)`
                            : `${assignment.submittedCount}/${assignment.assignedCount} (${assignment.completionPercentage}%)`}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-border-sand pt-3">
                        <Link
                          to={getAdminMonitoringRoute(assignment.id)}
                          className="inline-flex items-center justify-center gap-1 rounded-[7px] border border-border-sand py-1.5 text-xs font-semibold text-brand-pine"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Monitor
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            setDrawerState({
                              open: true,
                              mode: 'edit',
                              assignment,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1 rounded-[7px] border border-border-sand py-1.5 text-xs font-semibold text-text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(assignment)}
                          className="inline-flex items-center justify-center gap-1 rounded-[7px] border border-status-overdue-border bg-status-overdue-bg py-1.5 text-xs font-semibold text-status-overdue-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </>
      )}

      <AssignmentFormDrawer
        isOpen={drawerState.open}
        mode={drawerState.mode}
        assignment={drawerState.assignment}
        students={students}
        submissionsByKey={submissionsByKey}
        onClose={() =>
          setDrawerState({ open: false, mode: 'create', assignment: null })
        }
        onSave={handleSave}
      />

      <DeleteAssignmentModal
        isOpen={Boolean(deleteTarget)}
        assignment={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirmDelete={handleConfirmDelete}
      />
    </div>
  )
}
