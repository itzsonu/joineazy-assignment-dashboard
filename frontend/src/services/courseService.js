import { STORAGE_KEYS } from '@/utils/constants'
import { inferLegacyAssignmentTarget } from '@/services/assignmentService'

const DEFAULT_TERM = 'Fall 2026'

/**
 * Canonical academic titles for seeded courses (never derived from assignment titles).
 */
export const SEEDED_COURSE_TITLES = Object.freeze({
  'SE-310': 'API Engineering & OpenAPI Standards',
  'CS-405': 'Database Systems & Query Optimization',
  'CS-401': 'Distributed Systems',
  'SE-302': 'Software Architecture & System Design',
  'CS-412': 'Graph Machine Learning Seminar',
})

/**
 * Earlier assignment titles accidentally written as course names during Phase 4 migration.
 * Used strictly for targeted, idempotent upgrades of unmodified legacy localStorage courses.
 */
const LEGACY_ASSIGNMENT_DERIVED_TITLES = Object.freeze({
  'SE-310': 'API Contract & OpenAPI Review',
  'CS-405': 'B-Tree Indexing Performance Audit',
  'CS-401': 'Distributed Consensus Lab Report',
  'SE-302': 'System Architecture Design Document',
  'CS-412': 'Graph Neural Networks Reading Reflection',
})

function getLocalStorageSafe() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export function normalizeCourseCode(code) {
  return String(code ?? '').trim().toUpperCase()
}

export function makeCourseId(code, existingCourses = []) {
  const slug =
    normalizeCourseCode(code)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'course'
  const base = `course-${slug}`
  const existingIds = new Set(existingCourses.map((course) => course.id))
  if (!existingIds.has(base)) return base

  let suffix = 2
  while (existingIds.has(`${base}-${suffix}`)) {
    suffix += 1
  }
  return `${base}-${suffix}`
}

export function normalizeCourse(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null
  if (typeof record.id !== 'string' || !record.id.trim()) return null

  const code = normalizeCourseCode(record.code || record.id)
  if (!code) return null

  return {
    id: record.id.trim(),
    code,
    title: typeof record.title === 'string' && record.title.trim() ? record.title.trim() : code,
    term: typeof record.term === 'string' && record.term.trim() ? record.term.trim() : DEFAULT_TERM,
    instructorId: typeof record.instructorId === 'string' ? record.instructorId : '',
    enrolledStudentIds: Array.isArray(record.enrolledStudentIds)
      ? [...new Set(record.enrolledStudentIds.filter((id) => typeof id === 'string'))]
      : [],
  }
}

export function loadCoursesList() {
  const storage = getLocalStorageSafe()
  try {
    const raw = storage?.getItem(STORAGE_KEYS.COURSES)
    if (!raw) return []

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      storage?.removeItem(STORAGE_KEYS.COURSES)
      return []
    }

    return parsed.map(normalizeCourse).filter(Boolean)
  } catch {
    storage?.removeItem(STORAGE_KEYS.COURSES)
    return []
  }
}

export function saveCoursesList(courses) {
  const storage = getLocalStorageSafe()
  try {
    storage?.setItem(STORAGE_KEYS.COURSES, JSON.stringify(courses))
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}

/**
 * Additive, idempotent migration:
 * - Creates exactly ONE course per unique existing assignment `courseCode`
 *   (never merges distinct codes or overwrites existing courses).
 * - Preserves existing instructorId and assignedStudentIds from each assignment
 *   without inventing unsupported relationships.
 * - Backfills `courseId` on assignments while retaining `courseCode`.
 */
export function migrateCoursesFromAssignments(existingCourses = [], assignments = []) {
  const nextCourses = existingCourses.map((course) => ({
    ...course,
    enrolledStudentIds: [...(course.enrolledStudentIds ?? [])],
  }))
  const coursesByCode = new Map(
    nextCourses.map((course) => [normalizeCourseCode(course.code), course]),
  )

  let coursesChanged = false

  for (const assignment of assignments) {
    if (!assignment || typeof assignment !== 'object') continue
    const code = normalizeCourseCode(assignment.courseCode || assignment.id)
    if (!code) continue

    let course = coursesByCode.get(code)
    if (!course) {
      course = {
        id: makeCourseId(code, nextCourses),
        code,
        title: SEEDED_COURSE_TITLES[code] ?? `${code} Course`,
        term: DEFAULT_TERM,
        instructorId:
          typeof assignment.instructorId === 'string' ? assignment.instructorId : '',
        enrolledStudentIds: Array.isArray(assignment.assignedStudentIds)
          ? [...new Set(assignment.assignedStudentIds.filter((id) => typeof id === 'string'))]
          : [],
      }
      nextCourses.push(course)
      coursesByCode.set(code, course)
      coursesChanged = true
    } else if (
      SEEDED_COURSE_TITLES[code] &&
      course.title === LEGACY_ASSIGNMENT_DERIVED_TITLES[code]
    ) {
      // Targeted idempotent upgrade: fix legacy assignment-derived course title
      // without touching custom Professor-renamed courses or enrolment/data.
      course.title = SEEDED_COURSE_TITLES[code]
      coursesChanged = true
    }
  }

  let assignmentsChanged = false
  const nextAssignments = assignments.map((assignment) => {
    if (!assignment || typeof assignment !== 'object') return assignment
    const code = normalizeCourseCode(assignment.courseCode || assignment.id)
    const matchedCourse = coursesByCode.get(code)
    if (!matchedCourse) return assignment

    const needsCourseId = assignment.courseId !== matchedCourse.id
    const inferredTarget = inferLegacyAssignmentTarget(assignment, matchedCourse)
    const needsTarget =
      assignment.assignmentTarget !== 'all' &&
      assignment.assignmentTarget !== 'selected'

    if (!needsCourseId && !needsTarget) return assignment
    assignmentsChanged = true
    return {
      ...assignment,
      courseId: matchedCourse.id,
      courseCode: assignment.courseCode || matchedCourse.code,
      assignmentTarget: needsTarget ? inferredTarget : assignment.assignmentTarget,
    }
  })

  return {
    courses: nextCourses,
    assignments: nextAssignments,
    coursesChanged,
    assignmentsChanged,
  }
}

export function validateCourseForm({ code, title, term }, existingCourses = [], excludeCourseId = null) {
  const errors = {}
  const normalizedCode = normalizeCourseCode(code)

  if (!normalizedCode) {
    errors.code = 'Course code is required (e.g., CS-420).'
  } else {
    const duplicate = existingCourses.some(
      (course) =>
        course.id !== excludeCourseId &&
        normalizeCourseCode(course.code) === normalizedCode,
    )
    if (duplicate) {
      errors.code = `A course with code ${normalizedCode} already exists.`
    }
  }

  if (!String(title ?? '').trim()) {
    errors.title = 'Course title is required.'
  }

  if (!String(term ?? '').trim()) {
    errors.term = 'Term is required (e.g., Fall 2026).'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}
