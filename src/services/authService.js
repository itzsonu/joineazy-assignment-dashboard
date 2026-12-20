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

export function loadStoredSession() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.AUTH_SESSION)
    if (!raw) return null

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.userId !== 'string') {
      window.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION)
      return null
    }

    const user = findUserById(parsed.userId)
    if (!user || user.role !== parsed.role) {
      window.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION)
      return null
    }

    return user
  } catch {
    window.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION)
    return null
  }
}

export function saveStoredSession(user) {
  try {
    const payload = {
      userId: user.id,
      role: user.role,
      signedInAt: new Date().toISOString(),
    }
    window.localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(payload))
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION)
  } catch {
    // Ignore storage errors gracefully.
  }
}
