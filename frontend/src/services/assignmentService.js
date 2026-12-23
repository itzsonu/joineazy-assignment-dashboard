import { SEEDED_ASSIGNMENTS } from '@/data/assignments'
import { SEEDED_GROUP_ASSIGNMENTS } from '@/data/groups'
import { ASSIGNMENT_TARGETS, STORAGE_KEYS } from '@/utils/constants'

const CURRENT_SEED_VERSION = '2'

const SEEDED_ALL_FIVE_IDS = Object.freeze([
  'ST-2026-01',
  'ST-2026-02',
  'ST-2026-03',
  'ST-2026-04',
  'ST-2026-05',
])

const SEEDED_EXPLICIT_ALL_IDS = new Set([
  'SE-310',
  'CS-405',
  'CS-401',
  'SE-302',
  'CS-401-GRP',
])

const LEGACY_ONEDRIVE_HOMEPAGE = 'https://onedrive.live.com/'

const SEEDED_DUE_OFFSETS = Object.freeze({
  'SE-310': -6,
  'CS-405': -1,
  'CS-401': 4,
  'CS-401-GRP': 6,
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
  return [...SEEDED_ASSIGNMENTS, ...SEEDED_GROUP_ASSIGNMENTS].map((assignment) =>
    normalizeAssignment({
      ...assignment,
      dueDate: relativeSeedDate(SEEDED_DUE_OFFSETS[assignment.id] ?? 7, baseDate),
    }),
  )
}

function appendMissingGroupSeeds(existingList) {
  const existingIds = new Set(existingList.map((item) => item.id))
  const baseDate = new Date()
  let added = false
  const next = [...existingList]
  for (const seed of SEEDED_GROUP_ASSIGNMENTS) {
    if (!existingIds.has(seed.id)) {
      next.push(
        normalizeAssignment({
          ...seed,
          dueDate: relativeSeedDate(SEEDED_DUE_OFFSETS[seed.id] ?? 6, baseDate),
        }),
      )
      added = true
    }
  }
  return { list: next, added }
}

export function inferLegacyAssignmentTarget(record, matchedCourse = null) {
  if (
    record?.assignmentTarget === ASSIGNMENT_TARGETS.ALL ||
    record?.assignmentTarget === ASSIGNMENT_TARGETS.SELECTED
  ) {
    return record.assignmentTarget
  }

  // Canonical CS-412 seed is explicitly a Selected Students assignment (3 of 5).
  if (record?.id === 'CS-412') {
    return ASSIGNMENT_TARGETS.SELECTED
  }

  const assignedIds = Array.isArray(record?.assignedStudentIds)
    ? [...new Set(record.assignedStudentIds.filter((id) => typeof id === 'string'))]
    : []
  const assignedSet = new Set(assignedIds)

  // If course enrolment context is known, only migrate to 'all' when every
  // enrolled student in that course is already assigned; otherwise preserve 'selected'.
  if (matchedCourse && Array.isArray(matchedCourse.enrolledStudentIds) && matchedCourse.enrolledStudentIds.length > 0) {
    const coversAllEnrolled = matchedCourse.enrolledStudentIds.every((id) =>
      assignedSet.has(id),
    )
    return coversAllEnrolled ? ASSIGNMENT_TARGETS.ALL : ASSIGNMENT_TARGETS.SELECTED
  }

  // Without course context, only infer 'all' for unmodified canonical seeded 'all'
  // assignments that still include all 5 seeded students. Never widen subsets!
  if (
    SEEDED_EXPLICIT_ALL_IDS.has(record?.id) &&
    SEEDED_ALL_FIVE_IDS.every((id) => assignedSet.has(id))
  ) {
    return ASSIGNMENT_TARGETS.ALL
  }

  return ASSIGNMENT_TARGETS.SELECTED
}

export function normalizeAssignment(record, matchedCourse = null) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null
  const normalized = { ...record }
  normalized.rubric = Array.isArray(normalized.rubric)
    ? normalized.rubric.filter((item) => typeof item === 'string')
    : []
  normalized.assignedStudentIds = Array.isArray(normalized.assignedStudentIds)
    ? [...new Set(normalized.assignedStudentIds.filter((id) => typeof id === 'string'))]
    : []
  normalized.assignmentTarget = inferLegacyAssignmentTarget(normalized, matchedCourse)
  normalized.driveLinks = Array.isArray(normalized.driveLinks)
    ? normalized.driveLinks
      .filter((link) => link && typeof link === 'object')
      .map((link, index) => ({
        id: typeof link.id === 'string' ? link.id : `link-${normalized.id ?? 'assignment'}-${index}`,
        label: typeof link.label === 'string' && link.label.trim() ? link.label.trim() : 'Unnamed resource',
        url: typeof link.url === 'string' ? link.url : null,
        isDemoPlaceholder: Boolean(link.isDemoPlaceholder),
        ...(link.placeholderProvider === 'onedrive'
          ? { placeholderProvider: 'onedrive' }
          : {}),
      }))
    : []
  if (typeof normalized.description !== 'string') normalized.description = ''
  if (typeof normalized.courseCode !== 'string') normalized.courseCode = normalized.id ?? 'Assignment'
  if (typeof normalized.title !== 'string') normalized.title = normalized.courseCode
  if (normalized.submissionType !== 'group' && normalized.submissionType !== 'individual') {
    normalized.submissionType = 'individual'
  }
  if (typeof normalized.oneDriveLink !== 'string') normalized.oneDriveLink = ''
  // Upgrade legacy seeded CS-401-GRP bare OneDrive homepage URL to an honest pending placeholder.
  if (
    normalized.id === 'CS-401-GRP' &&
    normalized.oneDriveLink.trim().replace(/\/$/, '') ===
      LEGACY_ONEDRIVE_HOMEPAGE.replace(/\/$/, '')
  ) {
    normalized.oneDriveLink = ''
    if (!normalized.driveLinks.some((l) => l.id === 'link-cs-401-grp-onedrive-pending')) {
      normalized.driveLinks.push({
        id: 'link-cs-401-grp-onedrive-pending',
        label: 'Raft_Walkthrough_Guide.pptx',
        url: null,
        isDemoPlaceholder: true,
        placeholderProvider: 'onedrive',
      })
    }
  }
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
      window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, CURRENT_SEED_VERSION)
      return freshSeeds
    }

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(STORAGE_KEYS.ASSIGNMENTS)
      const freshSeeds = cloneSeededAssignments()
      window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(freshSeeds))
      window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, CURRENT_SEED_VERSION)
      return freshSeeds
    }

    let migrated = false
    let storedCourses = []
    try {
      const rawCourses = window.localStorage.getItem(STORAGE_KEYS.COURSES)
      const parsedCourses = rawCourses ? JSON.parse(rawCourses) : []
      if (Array.isArray(parsedCourses)) storedCourses = parsedCourses
    } catch {
      storedCourses = []
    }
    const coursesById = new Map(
      storedCourses.filter((c) => c && typeof c.id === 'string').map((c) => [c.id, c]),
    )

    const normalized = parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.instructorId === 'string' &&
          Array.isArray(item.assignedStudentIds),
      )
      .map((item) => {
        const hadTarget =
          item.assignmentTarget === ASSIGNMENT_TARGETS.ALL ||
          item.assignmentTarget === ASSIGNMENT_TARGETS.SELECTED
        const hadHomepageOneDrive =
          item.id === 'CS-401-GRP' &&
          typeof item.oneDriveLink === 'string' &&
          item.oneDriveLink.trim().replace(/\/$/, '') ===
            LEGACY_ONEDRIVE_HOMEPAGE.replace(/\/$/, '')
        if (!hadTarget || hadHomepageOneDrive) migrated = true
        return normalizeAssignment(item, item.courseId ? coursesById.get(item.courseId) ?? null : null)
      })

    const storedVersion = window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION)
    if (storedVersion !== CURRENT_SEED_VERSION) {
      const baseDate = new Date()
      let migratedAssignments = normalized.map((item) => {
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
      const withGroupSeeds = appendMissingGroupSeeds(migratedAssignments)
      if (withGroupSeeds.added) {
        migratedAssignments = withGroupSeeds.list
        migrated = true
      }
      window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, CURRENT_SEED_VERSION)
      if (migrated) {
        window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(migratedAssignments))
      }
      return migratedAssignments
    }
    if (migrated) {
      window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(normalized))
    }
    return normalized
  } catch {
    window.localStorage.removeItem(STORAGE_KEYS.ASSIGNMENTS)
    const freshSeeds = cloneSeededAssignments()
    try {
      window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(freshSeeds))
      window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, CURRENT_SEED_VERSION)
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
