import { SEEDED_SUBMISSIONS } from '@/data/assignments'
import { STORAGE_KEYS } from '@/utils/constants'

/**
 * Loads persisted submissions merged cleanly over the canonical seeded map.
 * Seeded records remain untouched unless newly confirmed student submissions exist.
 */
export function loadSubmissionsMap() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SUBMISSIONS)
    if (!raw) {
      return { ...SEEDED_SUBMISSIONS }
    }

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      window.localStorage.removeItem(STORAGE_KEYS.SUBMISSIONS)
      return { ...SEEDED_SUBMISSIONS }
    }

    return {
      ...SEEDED_SUBMISSIONS,
      ...parsed,
    }
  } catch {
    window.localStorage.removeItem(STORAGE_KEYS.SUBMISSIONS)
    return { ...SEEDED_SUBMISSIONS }
  }
}

export function saveSubmissionsMap(submissionsMap) {
  try {
    // Persist only delta submissions beyond the immutable seeded baseline,
    // or full record entries so refreshes never lose any confirmed submission.
    const delta = {}
    for (const [key, value] of Object.entries(submissionsMap)) {
      if (!SEEDED_SUBMISSIONS[key]) {
        delta[key] = value
      }
    }
    window.localStorage.setItem(STORAGE_KEYS.SUBMISSIONS, JSON.stringify(delta))
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}
