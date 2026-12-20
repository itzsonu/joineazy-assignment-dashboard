import { SEEDED_USERS } from '@/data/users'
import { ROLES, STORAGE_KEYS } from '@/utils/constants'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function getUsersByRole(role) {
  return SEEDED_USERS.filter((user) => user.role === role)
}

export function findUserById(userId) {
  return SEEDED_USERS.find((user) => user.id === userId) ?? null
}

/**
 * Simulates client-side authentication against the canonical seeded accounts.
 * Accepts any non-empty password for a valid seeded email matching the selected role.
 */
export async function authenticateMockUser({ email, password, role }) {
  await delay(450)

  const normalizedEmail = (email ?? '').trim().toLowerCase()
  const trimmedPassword = (password ?? '').trim()

  if (!normalizedEmail) {
    return {
      ok: false,
      field: 'email',
      error: 'Please enter your @joineazy.edu email address.',
    }
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return {
      ok: false,
      field: 'email',
      error: 'Enter a valid email address (e.g., aarav.sharma@joineazy.edu).',
    }
  }

  if (!trimmedPassword) {
    return {
      ok: false,
      field: 'password',
      error: 'Please enter your password to continue.',
    }
  }

  const matchedUser = SEEDED_USERS.find(
    (user) => user.email.toLowerCase() === normalizedEmail,
  )

  if (!matchedUser) {
    return {
      ok: false,
      field: 'form',
      error: 'Incorrect email or password. Select a seeded account or check the address.',
    }
  }

  if (matchedUser.role !== role) {
    const targetPortal =
      matchedUser.role === ROLES.ADMIN ? 'Faculty Admin' : 'Student Portal'
    return {
      ok: false,
      field: 'form',
      error: `This account belongs to the ${targetPortal}. Switch portal tabs above to sign in.`,
    }
  }

  return { ok: true, user: matchedUser }
}

function readSessionFromStore(storage) {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.AUTH_SESSION)
    if (!raw) return null

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.userId !== 'string') {
      storage.removeItem(STORAGE_KEYS.AUTH_SESSION)
      return null
    }

    const user = findUserById(parsed.userId)
    if (!user || user.role !== parsed.role) {
      storage.removeItem(STORAGE_KEYS.AUTH_SESSION)
      return null
    }

    return user
  } catch {
    storage?.removeItem(STORAGE_KEYS.AUTH_SESSION)
    return null
  }
}

/**
 * Loads the active session from sessionStorage (ephemeral tab login) first,
 * falling back to localStorage ("Remember me" persistent login).
 */
export function loadStoredSession() {
  return (
    readSessionFromStore(window.sessionStorage) ??
    readSessionFromStore(window.localStorage)
  )
}

export function saveStoredSession(user, rememberMe = true) {
  try {
    // Always clear both stores first so switching accounts or toggling
    // "Remember me" never leaves a stale session behind in the other store.
    window.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION)
    window.sessionStorage.removeItem(STORAGE_KEYS.AUTH_SESSION)

    const payload = {
      userId: user.id,
      role: user.role,
      rememberMe: Boolean(rememberMe),
      signedInAt: new Date().toISOString(),
    }
    const targetStorage = rememberMe
      ? window.localStorage
      : window.sessionStorage
    targetStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(payload))
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION)
    window.sessionStorage.removeItem(STORAGE_KEYS.AUTH_SESSION)
  } catch {
    // Ignore storage errors gracefully.
  }
}
