import { SEEDED_USERS } from '@/data/users'
import { ROLES, STORAGE_KEYS, normalizeRole } from '@/utils/constants'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8
const SESSION_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getLocalStorageSafe() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

function getSessionStorageSafe() {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null
  } catch {
    return null
  }
}

/**
 * Lightweight deterministic demo digest (NOT cryptographically production-secure).
 * Ensures plain passwords are never saved in localStorage or session tokens.
 */
function demoDigest(input) {
  const salted = `joineazy-demo-v1:${String(input)}`
  let hash = 2166136261
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `dj1_${(hash >>> 0).toString(16).padStart(8, '0')}`
}

function toBase64Url(value) {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  const padLen = (4 - (padded.length % 4)) % 4
  const binary = atob(padded + '='.repeat(padLen))
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function createNonce() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 12)
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Generates a simulated JWT-style token (header.payload.signature).
 * Never embeds passwords or sensitive credentials.
 */
export function createSimulatedToken(user, ttlMs = SESSION_TTL_MS, nowMs = Date.now()) {
  const header = toBase64Url(JSON.stringify({ alg: 'HS256-SIM', typ: 'JWT' }))
  const iat = Math.floor(nowMs / 1000)
  const exp = Math.floor((nowMs + ttlMs) / 1000)
  const payloadObj = {
    sub: user.id,
    role: user.role,
    jti: createNonce(),
    iat,
    exp,
  }
  const payload = toBase64Url(JSON.stringify(payloadObj))
  const sig = toBase64Url(demoDigest(`${header}.${payload}`))
  return `${header}.${payload}.${sig}`
}

/**
 * Validates format, simulated signature, and expiration of a simulated JWT-style token.
 */
export function validateSimulatedToken(token, nowMs = Date.now()) {
  if (typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null

  const [header, payload, signature] = parts
  const expectedSig = toBase64Url(demoDigest(`${header}.${payload}`))
  if (signature !== expectedSig) return null

  try {
    const decoded = JSON.parse(fromBase64Url(payload))
    if (
      !decoded ||
      typeof decoded.sub !== 'string' ||
      !normalizeRole(decoded.role) ||
      typeof decoded.exp !== 'number'
    ) {
      return null
    }
    if (decoded.exp * 1000 <= nowMs) {
      return null
    }
    return decoded
  } catch {
    return null
  }
}

function deriveInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '??'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function sanitizeUser(user) {
  if (!user) return null
  const publicUser = { ...user }
  delete publicUser.passwordHash
  return publicUser
}

function generateUserId(role, existingUsers) {
  const existingIds = new Set(existingUsers.map((user) => user.id))
  const prefix = role === ROLES.ADMIN ? 'AD' : 'ST-2026'
  let index = existingUsers.filter((user) => user.role === role).length + 1
  let candidate = `${prefix}-${String(index).padStart(2, '0')}`
  while (existingIds.has(candidate)) {
    index += 1
    candidate = `${prefix}-${String(index).padStart(2, '0')}`
  }
  return candidate
}

/**
 * Loads only user-registered accounts from localStorage.
 * Recovers cleanly from corrupted JSON without touching seeded users.
 */
export function loadRegisteredUsers() {
  const storage = getLocalStorageSafe()
  try {
    const raw = storage?.getItem(STORAGE_KEYS.USERS)
    if (!raw) return []

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      storage?.removeItem(STORAGE_KEYS.USERS)
      return []
    }

    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.email === 'string' &&
        normalizeRole(item.role),
    )
  } catch {
    storage?.removeItem(STORAGE_KEYS.USERS)
    return []
  }
}

function saveRegisteredUsers(users) {
  const storage = getLocalStorageSafe()
  try {
    storage?.setItem(STORAGE_KEYS.USERS, JSON.stringify(users))
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
  }
}

function getAllUserRecords() {
  const registered = loadRegisteredUsers()
  const seededEmails = new Set(SEEDED_USERS.map((user) => user.email.toLowerCase()))
  const merged = [...SEEDED_USERS]
  for (const user of registered) {
    if (!seededEmails.has(user.email.toLowerCase())) {
      merged.push(user)
    }
  }
  return merged
}

export function getAllUsers() {
  return getAllUserRecords().map(sanitizeUser)
}

export function getUsersByRole(role) {
  const normalized = normalizeRole(role)
  if (!normalized) return []
  return getAllUsers().filter((user) => user.role === normalized)
}

export function findUserById(userId) {
  const match = getAllUserRecords().find((user) => user.id === userId)
  return sanitizeUser(match ?? null)
}

/**
 * Registers a new Student or Professor (stored internally as "admin") account
 * in localStorage without modifying existing seeded demo accounts.
 */
export async function registerMockUser({
  name,
  email,
  password,
  confirmPassword,
  role,
}) {
  await delay(400)

  const trimmedName = (name ?? '').trim()
  const normalizedEmail = (email ?? '').trim().toLowerCase()
  const rawPassword = String(password ?? '')
  const rawConfirm = String(confirmPassword ?? '')
  const internalRole = normalizeRole(role)

  if (!trimmedName || trimmedName.length < 2) {
    return {
      ok: false,
      field: 'name',
      error: 'Please enter your full name (at least 2 characters).',
    }
  }

  if (!normalizedEmail) {
    return {
      ok: false,
      field: 'email',
      error: 'Please enter your email address.',
    }
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return {
      ok: false,
      field: 'email',
      error: 'Enter a valid email address (e.g., name@joineazy.edu).',
    }
  }

  if (!internalRole) {
    return {
      ok: false,
      field: 'role',
      error: 'Select either Student or Professor.',
    }
  }

  if (rawPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      field: 'password',
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    }
  }

  if (rawPassword !== rawConfirm) {
    return {
      ok: false,
      field: 'confirmPassword',
      error: 'Passwords do not match.',
    }
  }

  const allUsers = getAllUserRecords()
  const exists = allUsers.some(
    (user) => user.email.toLowerCase() === normalizedEmail,
  )
  if (exists) {
    return {
      ok: false,
      field: 'email',
      error: 'An account with this email already exists. Try signing in instead.',
    }
  }

  const isAdmin = internalRole === ROLES.ADMIN
  const newUserRecord = {
    id: generateUserId(internalRole, allUsers),
    name: trimmedName,
    email: normalizedEmail,
    role: internalRole,
    initials: deriveInitials(trimmedName),
    subtitle: isAdmin ? 'Registered Faculty' : 'Registered Student',
    avatarBg: isAdmin ? '#235346' : '#EDF4F1',
    avatarText: isAdmin ? '#FAF9F6' : '#1E4D40',
    passwordHash: demoDigest(rawPassword),
    createdAt: new Date().toISOString(),
  }

  const registered = loadRegisteredUsers()
  saveRegisteredUsers([...registered, newUserRecord])

  return { ok: true, user: sanitizeUser(newUserRecord) }
}

/**
 * Simulates client-side authentication against both seeded and registered accounts.
 * - Registered accounts verify password against stored demo digest.
 * - Seeded demo accounts accept any non-empty password for Round 1 compatibility.
 */
export async function authenticateMockUser({ email, password, role }) {
  await delay(450)

  const normalizedEmail = (email ?? '').trim().toLowerCase()
  const trimmedPassword = (password ?? '').trim()
  const internalRole = normalizeRole(role)

  if (!normalizedEmail) {
    return {
      ok: false,
      field: 'email',
      error: 'Please enter your email address.',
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

  const matchedUser = getAllUserRecords().find(
    (user) => user.email.toLowerCase() === normalizedEmail,
  )

  if (!matchedUser) {
    return {
      ok: false,
      field: 'form',
      error: 'Incorrect email or password. Check your credentials or create an account.',
    }
  }

  if (!matchedUser.passwordHash || matchedUser.passwordHash !== demoDigest(password)) {
    return {
      ok: false,
      field: 'form',
      error: 'Incorrect email or password. Please try again.',
    }
  }

  if (internalRole && matchedUser.role !== internalRole) {
    const targetPortal =
      matchedUser.role === ROLES.ADMIN ? 'Professor' : 'Student Portal'
    return {
      ok: false,
      field: 'form',
      error: `This account belongs to the ${targetPortal} portal. Switch portal tabs above to sign in.`,
    }
  }

  return { ok: true, user: sanitizeUser(matchedUser) }
}

function readSessionRecordFromStore(storage) {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.AUTH_SESSION)
    if (!raw) return null

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.userId !== 'string') {
      storage.removeItem(STORAGE_KEYS.AUTH_SESSION)
      return null
    }

    const storedRole = normalizeRole(parsed.role)
    if (!storedRole) {
      storage.removeItem(STORAGE_KEYS.AUTH_SESSION)
      return null
    }

    // Validate simulated JWT token when present (Round 2 sessions).
    // Legacy Round 1 sessions without a token remain readable for compatibility.
    if (parsed.token !== undefined) {
      const claims = validateSimulatedToken(parsed.token)
      if (!claims || claims.sub !== parsed.userId || normalizeRole(claims.role) !== storedRole) {
        storage.removeItem(STORAGE_KEYS.AUTH_SESSION)
        return null
      }
    }

    const user = findUserById(parsed.userId)
    if (!user || user.role !== storedRole) {
      storage.removeItem(STORAGE_KEYS.AUTH_SESSION)
      return null
    }

    return {
      user,
      token: typeof parsed.token === 'string' ? parsed.token : null,
    }
  } catch {
    storage?.removeItem(STORAGE_KEYS.AUTH_SESSION)
    return null
  }
}

/**
 * Loads the active session record ({ user, token }) from sessionStorage first,
 * falling back to localStorage ("Remember me" persistent login).
 */
export function loadStoredSessionRecord() {
  return (
    readSessionRecordFromStore(getSessionStorageSafe()) ??
    readSessionRecordFromStore(getLocalStorageSafe())
  )
}

export function loadStoredSession() {
  return loadStoredSessionRecord()?.user ?? null
}

export function saveStoredSession(user, rememberMe = true) {
  try {
    const local = getLocalStorageSafe()
    const session = getSessionStorageSafe()

    // Clear both stores first so account switching or toggling Remember Me
    // never leaves a stale session behind.
    local?.removeItem(STORAGE_KEYS.AUTH_SESSION)
    session?.removeItem(STORAGE_KEYS.AUTH_SESSION)

    const token = createSimulatedToken(user)
    const payload = {
      token,
      userId: user.id,
      role: user.role,
      rememberMe: Boolean(rememberMe),
      signedInAt: new Date().toISOString(),
    }
    const targetStorage = rememberMe ? local : session
    targetStorage?.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(payload))
    return token
  } catch {
    // Ignore storage quota/privacy-mode errors gracefully.
    return null
  }
}

export function clearStoredSession() {
  try {
    getLocalStorageSafe()?.removeItem(STORAGE_KEYS.AUTH_SESSION)
    getSessionStorageSafe()?.removeItem(STORAGE_KEYS.AUTH_SESSION)
  } catch {
    // Ignore storage errors gracefully.
  }
}
