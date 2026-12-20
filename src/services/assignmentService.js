import { SEEDED_ASSIGNMENTS } from '@/data/assignments'
import { STORAGE_KEYS } from '@/utils/constants'

function cloneSeededAssignments() {
  return SEEDED_ASSIGNMENTS.map((assignment) => ({
    ...assignment,
    rubric: [...(assignment.rubric ?? [])],
    assignedStudentIds: [...assignment.assignedStudentIds],
    driveLinks: assignment.driveLinks.map((link) => ({ ...link })),
  }))
}

/**
 * Loads the persisted assignments list, falling back cleanly to the canonical
 * seeded assignments when storage is empty or corrupted.
 */
export function loadAssignmentsList() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.ASSIGNMENTS)
    if (!raw) {
      return cloneSeededAssignments()
    }

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(STORAGE_KEYS.ASSIGNMENTS)
      return cloneSeededAssignments()
    }

    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.instructorId === 'string' &&
        Array.isArray(item.assignedStudentIds),
    )
  } catch {
    window.localStorage.removeItem(STORAGE_KEYS.ASSIGNMENTS)
    return cloneSeededAssignments()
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
