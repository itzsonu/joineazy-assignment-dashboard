import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAssignments } from '@/hooks/useAssignments'
import {
  loadCoursesList,
  makeCourseId,
  migrateCoursesFromAssignments,
  normalizeCourseCode,
  saveCoursesList,
  validateCourseForm,
} from '@/services/courseService'
import {
  loadGroupsList,
  removeStudentFromCourseGroups,
  saveGroupsList,
} from '@/services/groupService'
import { STORAGE_KEYS } from '@/utils/constants'
import { CourseContext } from './courseContextValue.js'

export function CourseProvider({ children }) {
  const { assignments, usersById, attachCourseIds, syncCourseEnrollment } =
    useAssignments()
  const [courses, setCourses] = useState(() => {
    const existing = loadCoursesList()
    const result = migrateCoursesFromAssignments(existing, assignments)
    if (result.coursesChanged) {
      saveCoursesList(result.courses)
    }
    return result.courses
  })

  // Idempotently backfill `courseId` on existing assignments once mounted.
  useEffect(() => {
    const result = migrateCoursesFromAssignments(courses, assignments)
    if (result.coursesChanged) {
      saveCoursesList(result.courses)
      setCourses(result.courses)
    }
    if (result.assignmentsChanged) {
      attachCourseIds(result.assignments)
    }
  }, [courses, assignments, attachCourseIds])

  // Sync course changes across open browser tabs.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === STORAGE_KEYS.COURSES) {
        setCourses(loadCoursesList())
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const getCourseById = useCallback(
    (courseId) => courses.find((course) => course.id === courseId) ?? null,
    [courses],
  )

  const getCoursesForProfessor = useCallback(
    (professorId) => {
      if (!professorId) return []
      return courses
        .filter((course) => course.instructorId === professorId)
        .map((course) => ({
          ...course,
          instructorName: usersById?.[course.instructorId]?.name ?? 'Professor',
        }))
    },
    [courses, usersById],
  )

  const getCoursesForStudent = useCallback(
    (studentId) => {
      if (!studentId) return []
      return courses
        .filter((course) => course.enrolledStudentIds.includes(studentId))
        .map((course) => ({
          ...course,
          instructorName: usersById?.[course.instructorId]?.name ?? 'Professor',
        }))
    },
    [courses, usersById],
  )

  const createCourse = useCallback(
    ({ professorId, code, title, term, enrolledStudentIds = [] }) => {
      if (!professorId || usersById?.[professorId]?.role !== 'admin') {
        return { ok: false, error: 'Only Professors can create courses.' }
      }

      const validation = validateCourseForm({ code, title, term }, courses)
      if (!validation.isValid) {
        return { ok: false, errors: validation.errors, error: Object.values(validation.errors)[0] }
      }

      const newCourse = {
        id: makeCourseId(code, courses),
        code: normalizeCourseCode(code),
        title: title.trim(),
        term: term.trim(),
        instructorId: professorId,
        enrolledStudentIds: [...new Set(enrolledStudentIds.filter((id) => typeof id === 'string'))],
      }

      const nextCourses = [...courses, newCourse]
      saveCoursesList(nextCourses)
      setCourses(nextCourses)
      return { ok: true, course: newCourse }
    },
    [courses, usersById],
  )

  const updateCourse = useCallback(
    ({ courseId, professorId, patch }) => {
      const target = courses.find((course) => course.id === courseId)
      if (!target) {
        return { ok: false, error: 'Course not found.' }
      }
      if (target.instructorId !== professorId) {
        return { ok: false, error: 'You can only manage courses that you teach.' }
      }

      const nextCode = patch.code !== undefined ? patch.code : target.code
      const nextTitle = patch.title !== undefined ? patch.title : target.title
      const nextTerm = patch.term !== undefined ? patch.term : target.term
      const validation = validateCourseForm(
        { code: nextCode, title: nextTitle, term: nextTerm },
        courses,
        courseId,
      )
      if (!validation.isValid) {
        return { ok: false, errors: validation.errors, error: Object.values(validation.errors)[0] }
      }

      const updated = {
        ...target,
        code: normalizeCourseCode(nextCode),
        title: nextTitle.trim(),
        term: nextTerm.trim(),
        enrolledStudentIds: Array.isArray(patch.enrolledStudentIds)
          ? [...new Set(patch.enrolledStudentIds.filter((id) => typeof id === 'string'))]
          : target.enrolledStudentIds,
      }

      const nextCourses = courses.map((course) =>
        course.id === courseId ? updated : course,
      )
      saveCoursesList(nextCourses)
      setCourses(nextCourses)
      return { ok: true, course: updated }
    },
    [courses],
  )

  const enrollStudent = useCallback(
    ({ courseId, studentId, professorId = null }) => {
      const target = courses.find((course) => course.id === courseId)
      if (!target) {
        return { ok: false, error: 'Course not found.' }
      }
      if (professorId && target.instructorId !== professorId) {
        return { ok: false, error: 'You can only manage enrolment for your own courses.' }
      }
      if (!studentId || !usersById?.[studentId]) {
        return { ok: false, error: 'Student account not found.' }
      }
      if (target.enrolledStudentIds.includes(studentId)) {
        return { ok: true, course: target, alreadyEnrolled: true }
      }

      const updated = {
        ...target,
        enrolledStudentIds: [...target.enrolledStudentIds, studentId],
      }
      const nextCourses = courses.map((course) =>
        course.id === courseId ? updated : course,
      )
      saveCoursesList(nextCourses)
      setCourses(nextCourses)
      syncCourseEnrollment(courseId, updated.enrolledStudentIds)
      return { ok: true, course: updated }
    },
    [courses, usersById, syncCourseEnrollment],
  )

  const unenrollStudent = useCallback(
    ({ courseId, studentId, professorId = null }) => {
      const target = courses.find((course) => course.id === courseId)
      if (!target) {
        return { ok: false, error: 'Course not found.' }
      }
      if (professorId && target.instructorId !== professorId) {
        return { ok: false, error: 'You can only manage enrolment for your own courses.' }
      }
      if (!target.enrolledStudentIds.includes(studentId)) {
        return { ok: true, course: target }
      }

      // Removing from course enrolment never deletes historical submissions,
      // but removes the student from all course groups (transferring leadership
      // or removing empty groups) and updates 'all'/'selected' assignment audiences.
      const updated = {
        ...target,
        enrolledStudentIds: target.enrolledStudentIds.filter((id) => id !== studentId),
      }
      const nextCourses = courses.map((course) =>
        course.id === courseId ? updated : course,
      )
      saveCoursesList(nextCourses)
      setCourses(nextCourses)
      syncCourseEnrollment(courseId, updated.enrolledStudentIds)

      const groupRemoval = removeStudentFromCourseGroups(
        loadGroupsList(),
        courseId,
        studentId,
      )
      if (groupRemoval.changed) {
        saveGroupsList(groupRemoval.groups)
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('joineazy:groups-updated'))
        }
      }
      return { ok: true, course: updated, groupChanges: groupRemoval }
    },
    [courses, syncCourseEnrollment],
  )

  const value = useMemo(
    () => ({
      courses,
      getCourseById,
      getCoursesForProfessor,
      getCoursesForStudent,
      createCourse,
      updateCourse,
      enrollStudent,
      unenrollStudent,
    }),
    [
      courses,
      getCourseById,
      getCoursesForProfessor,
      getCoursesForStudent,
      createCourse,
      updateCourse,
      enrollStudent,
      unenrollStudent,
    ],
  )

  return <CourseContext.Provider value={value}>{children}</CourseContext.Provider>
}
