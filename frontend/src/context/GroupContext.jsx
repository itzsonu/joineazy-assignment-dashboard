import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCourses } from '@/hooks/useCourses'
import {
  createGroupRecord,
  getGroupsForCourse,
  getStudentGroupInCourse,
  joinGroupRecord,
  loadGroupsList,
  saveGroupsList,
} from '@/services/groupService'
import { STORAGE_KEYS } from '@/utils/constants'
import { GroupContext } from './groupContextValue.js'

export function GroupProvider({ children }) {
  const { getCourseById } = useCourses()
  const [groups, setGroups] = useState(() => loadGroupsList())

  // Keep groups synchronized across open browser tabs and same-tab course removals.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === STORAGE_KEYS.GROUPS) {
        setGroups(loadGroupsList())
      }
    }
    function handleGroupsUpdated() {
      setGroups(loadGroupsList())
    }
    window.addEventListener('storage', handleStorage)
    window.addEventListener('joineazy:groups-updated', handleGroupsUpdated)
    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('joineazy:groups-updated', handleGroupsUpdated)
    }
  }, [])

  const getGroupsByCourse = useCallback(
    (courseId) => getGroupsForCourse(groups, courseId),
    [groups],
  )

  const getMyGroupInCourse = useCallback(
    (courseId, studentId) => getStudentGroupInCourse(groups, courseId, studentId),
    [groups],
  )

  const createGroup = useCallback(
    ({ courseId, studentId, name }) => {
      const course = getCourseById(courseId)
      const result = createGroupRecord({ groups, course, studentId, name })
      if (!result.ok) return result
      saveGroupsList(result.groups)
      setGroups(result.groups)
      return { ok: true, group: result.group }
    },
    [groups, getCourseById],
  )

  const joinGroup = useCallback(
    ({ courseId, groupId, studentId }) => {
      const course = getCourseById(courseId)
      const result = joinGroupRecord({ groups, course, groupId, studentId })
      if (!result.ok) return result
      saveGroupsList(result.groups)
      setGroups(result.groups)
      return { ok: true, group: result.group }
    },
    [groups, getCourseById],
  )

  const value = useMemo(
    () => ({
      groups,
      getGroupsByCourse,
      getMyGroupInCourse,
      createGroup,
      joinGroup,
    }),
    [groups, getGroupsByCourse, getMyGroupInCourse, createGroup, joinGroup],
  )

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>
}
