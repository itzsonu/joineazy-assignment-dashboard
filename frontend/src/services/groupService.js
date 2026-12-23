import { SEEDED_GROUPS } from '@/data/groups'
import { STORAGE_KEYS } from '@/utils/constants'

function getLocalStorageSafe() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export function normalizeGroup(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null
  if (
    typeof record.id !== 'string' ||
    !record.id.trim() ||
    typeof record.courseId !== 'string' ||
    !record.courseId.trim() ||
    typeof record.leaderId !== 'string' ||
    !record.leaderId.trim()
  ) {
    return null
  }

  const members = Array.isArray(record.memberIds)
    ? record.memberIds.filter((id) => typeof id === 'string' && id.trim())
    : []
  // Guarantee leader is always a member and prevent duplicate IDs.
  const memberIds = [...new Set([record.leaderId, ...members])]

  return {
    id: record.id.trim(),
    courseId: record.courseId.trim(),
    name:
      typeof record.name === 'string' && record.name.trim()
        ? record.name.trim()
        : 'Study Group',
    leaderId: record.leaderId.trim(),
    memberIds,
  }
}

function cloneSeededGroups() {
  return SEEDED_GROUPS.map(normalizeGroup).filter(Boolean)
}

export function loadGroupsList() {
  const storage = getLocalStorageSafe()
  try {
    const raw = storage?.getItem(STORAGE_KEYS.GROUPS)
    if (!raw) {
      const seeded = cloneSeededGroups()
      storage?.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(seeded))
      return seeded
    }

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      storage?.removeItem(STORAGE_KEYS.GROUPS)
      const seeded = cloneSeededGroups()
      storage?.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(seeded))
      return seeded
    }

    const normalized = parsed.map(normalizeGroup).filter(Boolean)
    return normalized
  } catch {
    storage?.removeItem(STORAGE_KEYS.GROUPS)
    return cloneSeededGroups()
  }
}

export function saveGroupsList(groups) {
  const storage = getLocalStorageSafe()
  try {
    storage?.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups))
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}

export function makeGroupId(courseId, existingGroups = []) {
  const existingIds = new Set(existingGroups.map((group) => group.id))
  const baseSlug =
    String(courseId ?? 'course')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'course'
  let index = existingGroups.filter((group) => group.courseId === courseId).length + 1
  let candidate = `grp-${baseSlug}-${index}`
  while (existingIds.has(candidate)) {
    index += 1
    candidate = `grp-${baseSlug}-${index}`
  }
  return candidate
}

export function getGroupsForCourse(groups = [], courseId) {
  if (!courseId) return []
  return groups.filter((group) => group.courseId === courseId)
}

export function getStudentGroupInCourse(groups = [], courseId, studentId) {
  if (!courseId || !studentId) return null
  return (
    groups.find(
      (group) =>
        group.courseId === courseId && group.memberIds.includes(studentId),
    ) ?? null
  )
}

export function createGroupRecord({ groups = [], course, studentId, name }) {
  if (!course || !studentId) {
    return { ok: false, error: 'Course or student account not found.' }
  }
  if (!course.enrolledStudentIds?.includes(studentId)) {
    return { ok: false, error: 'You must be enrolled in this course to create a group.' }
  }

  const trimmedName = String(name ?? '').trim()
  if (trimmedName.length < 2) {
    return {
      ok: false,
      field: 'name',
      error: 'Please enter a group name (at least 2 characters).',
    }
  }

  const existingMembership = getStudentGroupInCourse(groups, course.id, studentId)
  if (existingMembership) {
    return {
      ok: false,
      error: `You already belong to "${existingMembership.name}" in this course.`,
    }
  }

  const duplicateName = getGroupsForCourse(groups, course.id).some(
    (group) => group.name.toLowerCase() === trimmedName.toLowerCase(),
  )
  if (duplicateName) {
    return {
      ok: false,
      field: 'name',
      error: `A group named "${trimmedName}" already exists in this course.`,
    }
  }

  const newGroup = {
    id: makeGroupId(course.id, groups),
    courseId: course.id,
    name: trimmedName,
    leaderId: studentId,
    memberIds: [studentId],
  }

  return {
    ok: true,
    group: newGroup,
    groups: [...groups, newGroup],
  }
}

export function joinGroupRecord({ groups = [], course, groupId, studentId }) {
  if (!course || !studentId) {
    return { ok: false, error: 'Course or student account not found.' }
  }
  if (!course.enrolledStudentIds?.includes(studentId)) {
    return { ok: false, error: 'You must be enrolled in this course to join a group.' }
  }

  const target = groups.find((group) => group.id === groupId)
  if (!target || target.courseId !== course.id) {
    return { ok: false, error: 'Group not found in this course.' }
  }

  const existingMembership = getStudentGroupInCourse(groups, course.id, studentId)
  if (existingMembership) {
    if (existingMembership.id === target.id) {
      return { ok: false, error: 'You are already a member of this group.' }
    }
    return {
      ok: false,
      error: `You already belong to "${existingMembership.name}" in this course.`,
    }
  }

  const updated = {
    ...target,
    memberIds: [...new Set([target.leaderId, ...target.memberIds, studentId])],
  }
  const nextGroups = groups.map((group) =>
    group.id === target.id ? updated : group,
  )

  return { ok: true, group: updated, groups: nextGroups }
}
