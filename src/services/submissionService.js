import { SEEDED_SUBMISSIONS } from '@/data/assignments'
import { STORAGE_KEYS } from '@/utils/constants'

/**
 * Loads persisted submissions.
 * Supports both Phase 5 full snapshot format ({ __full: true, records }) so
 * deleted assignment records stay removed on refresh, and Phase 4 delta maps.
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

    if (parsed.__full === true && parsed.records && typeof parsed.records === 'object') {
      return { ...parsed.records }
    }

    // Backward compatibility for earlier Phase 4 delta entries.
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
    window.localStorage.setItem(
      STORAGE_KEYS.SUBMISSIONS,
      JSON.stringify({ __full: true, records: submissionsMap }),
    )
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}
