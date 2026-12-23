import { useContext } from 'react'
import { CourseContext } from '@/context/courseContextValue.js'

export function useCourses() {
  const ctx = useContext(CourseContext)
  if (!ctx) {
    throw new Error('useCourses must be used within a CourseProvider')
  }
  return ctx
}
