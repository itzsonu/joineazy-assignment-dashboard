import { STORAGE_KEYS } from '@/utils/constants'

/**
 * Loads persisted student-targeted notifications from localStorage.
 * Recovers cleanly from missing or corrupted JSON.
 */
export function loadNotifications() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)
    if (!raw) return []

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS)
      return []
    }

    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.recipientId === 'string' &&
        typeof item.message === 'string',
    )
  } catch {
    window.localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS)
    return []
  }
}

export function saveNotifications(notifications) {
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.NOTIFICATIONS,
      JSON.stringify(notifications),
    )
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}
