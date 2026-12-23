import { SEEDED_SUBMISSIONS } from '@/data/assignments'
import { SEEDED_GROUP_SUBMISSIONS } from '@/data/groups'
import { STORAGE_KEYS } from '@/utils/constants'

const DEFAULT_SUBMISSIONS = {
  ...SEEDED_SUBMISSIONS,
  ...SEEDED_GROUP_SUBMISSIONS,
}

/**
 * Loads persisted submissions.
 * Supports both Phase 5 full snapshot format ({ __full: true, records }) so
 * deleted assignment records stay removed on refresh, and Phase 4 delta maps.
 * Additively includes the fresh-install seeded group acknowledgement only if
 * not already present and not deleted in a v2 snapshot.
 */
export function loadSubmissionsMap() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SUBMISSIONS)
    if (!raw) {
      return { ...DEFAULT_SUBMISSIONS }
    }

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      window.localStorage.removeItem(STORAGE_KEYS.SUBMISSIONS)
      return { ...DEFAULT_SUBMISSIONS }
    }

    if (parsed.__full === true && parsed.records && typeof parsed.records === 'object') {
      const merged = { ...parsed.records }
      // Additive migration for pre-v2 snapshots that didn't have seeded group ack.
      if (parsed.seedVersion !== '2') {
        for (const [key, value] of Object.entries(SEEDED_GROUP_SUBMISSIONS)) {
          if (!merged[key]) {
            merged[key] = value
          }
        }
      }
      return merged
    }

    // Backward compatibility for earlier Phase 4 delta entries.
    return {
      ...DEFAULT_SUBMISSIONS,
      ...parsed,
    }
  } catch {
    window.localStorage.removeItem(STORAGE_KEYS.SUBMISSIONS)
    return { ...DEFAULT_SUBMISSIONS }
  }
}

export function saveSubmissionsMap(submissionsMap) {
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.SUBMISSIONS,
      JSON.stringify({ __full: true, seedVersion: '2', records: submissionsMap }),
    )
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}
