import { STORAGE_KEYS } from '@/utils/constants'

export function resetDemoData() {
  const keys = [
    STORAGE_KEYS.USERS,
    STORAGE_KEYS.AUTH_SESSION,
    STORAGE_KEYS.COURSES,
    STORAGE_KEYS.GROUPS,
    STORAGE_KEYS.ASSIGNMENTS,
    STORAGE_KEYS.SUBMISSIONS,
    STORAGE_KEYS.NOTIFICATIONS,
    STORAGE_KEYS.SEED_VERSION,
  ]

  for (const key of keys) {
    window.localStorage.removeItem(key)
    window.sessionStorage.removeItem(key)
  }

  window.localStorage.removeItem(STORAGE_KEYS.THEME)
  window.sessionStorage.removeItem(STORAGE_KEYS.THEME)
  if (typeof window.location?.assign === 'function') {
    window.location.assign('/login')
  }
}
