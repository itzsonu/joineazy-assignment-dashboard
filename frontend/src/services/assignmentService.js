import { SEEDED_ASSIGNMENTS } from '@/data/assignments'
import { STORAGE_KEYS } from '@/utils/constants'

const SEEDED_DUE_OFFSETS = Object.freeze({
  'SE-310': -6,
  'CS-405': -1,
  'CS-401': 4,
  'SE-302': 8,
  'CS-412': 16,
})

const ORIGINAL_SEED_DATES = Object.freeze({
  'SE-310': '2026-12-12T23:59:00+05:30',
  'CS-405': '2026-12-18T23:59:00+05:30',
  'CS-401': '2026-12-24T23:59:00+05:30',
  'SE-302': '2026-12-28T23:59:00+05:30',
  'CS-412': '2027-01-05T23:59:00+05:30',
})

function relativeSeedDate(offset, baseDate = new Date()) {
  const date = new Date(baseDate)
  date.setHours(23, 59, 0, 0)
  date.setDate(date.getDate() + offset)
  return date.toISOString()
}

function cloneSeededAssignments() {
  const baseDate = new Date()
  return SEEDED_ASSIGNMENTS.map((assignment) => normalizeAssignment({
    ...assignment,
    dueDate: relativeSeedDate(SEEDED_DUE_OFFSETS[assignment.id] ?? 7, baseDate),
  }))
}

export function normalizeAssignment(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null
  const normalized = { ...record }
  normalized.rubric = Array.isArray(normalized.rubric)
    ? normalized.rubric.filter((item) => typeof item === 'string')
    : []
  normalized.assignedStudentIds = Array.isArray(normalized.assignedStudentIds)
    ? [...new Set(normalized.assignedStudentIds.filter((id) => typeof id === 'string'))]
    : []
  normalized.driveLinks = Array.isArray(normalized.driveLinks)
    ? normalized.driveLinks
      .filter((link) => link && typeof link === 'object')
      .map((link, index) => ({
        id: typeof link.id === 'string' ? link.id : `link-${normalized.id ?? 'assignment'}-${index}`,
        label: typeof link.label === 'string' && link.label.trim() ? link.label.trim() : 'Unnamed resource',
        url: typeof link.url === 'string' ? link.url : null,
        isDemoPlaceholder: Boolean(link.isDemoPlaceholder),
      }))
    : []
  if (typeof normalized.description !== 'string') normalized.description = ''
  if (typeof normalized.courseCode !== 'string') normalized.courseCode = normalized.id ?? 'Assignment'
  if (typeof normalized.title !== 'string') normalized.title = normalized.courseCode
  if (normalized.submissionType !== 'group' && normalized.submissionType !== 'individual') {
    normalized.submissionType = 'individual'
  }
  if (typeof normalized.oneDriveLink !== 'string') normalized.oneDriveLink = ''
  return normalized
}

/**
 * Loads the persisted assignments list, falling back cleanly to the canonical
 * seeded assignments when storage is empty or corrupted.
 */
export function loadAssignmentsList() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.ASSIGNMENTS)
    if (!raw) {
      const freshSeeds = cloneSeededAssignments()
      window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(freshSeeds))
      window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, '1')
      return freshSeeds
    }

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(STORAGE_KEYS.ASSIGNMENTS)
      const freshSeeds = cloneSeededAssignments()
      window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(freshSeeds))
      window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, '1')
      return freshSeeds
    }

    let migrated = false
    const normalized = parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.instructorId === 'string' &&
        Array.isArray(item.assignedStudentIds),
    ).map((item) => normalizeAssignment(item))

    if (window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION) !== '1') {
      const baseDate = new Date()
      const migratedAssignments = normalized.map((item) => {
        if (
          SEEDED_DUE_OFFSETS[item.id] !== undefined &&
          item.dueDate === ORIGINAL_SEED_DATES[item.id]
        ) {
          migrated = true
          return {
            ...item,
            dueDate: relativeSeedDate(SEEDED_DUE_OFFSETS[item.id], baseDate),
          }
        }
        return item
      })
      window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, '1')
      if (migrated) {
        window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(migratedAssignments))
      }
      return migratedAssignments
    }
    return normalized
  } catch {
    window.localStorage.removeItem(STORAGE_KEYS.ASSIGNMENTS)
    const freshSeeds = cloneSeededAssignments()
    try {
      window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(freshSeeds))
      window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, '1')
    } catch {
      // Ignore storage quota/privacy-mode errors gracefully.
    }
    return freshSeeds
  }
}

export function saveAssignmentsList(assignments) {
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.ASSIGNMENTS,
      JSON.stringify(assignments),
    )
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}
