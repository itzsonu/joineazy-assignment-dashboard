import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    clear: () => map.clear(),
  }
}

async function loadModuleWithAliases(relPath, aliasMap = {}) {
  let code = fs.readFileSync(path.join(ROOT, relPath), 'utf8')
  for (const [alias, targetUrl] of Object.entries(aliasMap)) {
    code = code.replaceAll(`'${alias}'`, `'${targetUrl}'`)
    code = code.replaceAll(`"${alias}"`, `"${targetUrl}"`)
  }
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
  return { url: dataUrl, mod: await import(dataUrl) }
}

function relativeLuminance(hex) {
  const clean = hex.replace('#', '')
  const rgb = [0, 2, 4].map((i) => {
    const channel = parseInt(clean.slice(i, i + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA)
  const l2 = relativeLuminance(hexB)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

// Load real repository modules once with clean @/ alias mapping.
const constantsUrl = pathToFileURL(path.join(ROOT, 'src/utils/constants.js')).href
const constants = await import(constantsUrl)
const { ROLES, STORAGE_KEYS, THEMES, ASSIGNMENT_STATUS, ASSIGNMENT_TARGETS, SORT_OPTIONS } = constants

const usersLoaded = await loadModuleWithAliases('src/data/users.js', {
  '@/utils/constants': constantsUrl,
})
const { SEEDED_USERS, ADMIN_USERS, STUDENT_USERS } = usersLoaded.mod
const usersById = Object.fromEntries(SEEDED_USERS.map((u) => [u.id, u]))

const assignDataLoaded = await loadModuleWithAliases('src/data/assignments.js')
const { SEEDED_ASSIGNMENTS } = assignDataLoaded.mod

const groupDataLoaded = await loadModuleWithAliases('src/data/groups.js')
const { SEEDED_GROUPS, SEEDED_GROUP_ASSIGNMENTS, SEEDED_GROUP_SUBMISSIONS } = groupDataLoaded.mod

const authSvcLoaded = await loadModuleWithAliases('src/services/authService.js', {
  '@/data/users': usersLoaded.url,
  '@/utils/constants': constantsUrl,
})
const authSvc = authSvcLoaded.mod

const assignUtilsLoaded = await loadModuleWithAliases('src/utils/assignmentUtils.js', {
  '@/utils/constants': constantsUrl,
})
const assignUtils = assignUtilsLoaded.mod

const notifUtilsLoaded = await loadModuleWithAliases('src/utils/notificationUtils.js', {
  '@/utils/assignmentUtils': assignUtilsLoaded.url,
  '@/utils/constants': constantsUrl,
})
const notifUtils = notifUtilsLoaded.mod

const adminUtilsLoaded = await loadModuleWithAliases('src/utils/adminUtils.js', {
  '@/utils/constants': constantsUrl,
  '@/utils/assignmentUtils': assignUtilsLoaded.url,
})
const adminUtils = adminUtilsLoaded.mod

const assignSvcLoaded = await loadModuleWithAliases('src/services/assignmentService.js', {
  '@/data/assignments': assignDataLoaded.url,
  '@/data/groups': groupDataLoaded.url,
  '@/utils/constants': constantsUrl,
})
const assignSvc = assignSvcLoaded.mod

const subSvcLoaded = await loadModuleWithAliases('src/services/submissionService.js', {
  '@/data/assignments': assignDataLoaded.url,
  '@/data/groups': groupDataLoaded.url,
  '@/utils/constants': constantsUrl,
})
const subSvc = subSvcLoaded.mod

const notifSvcLoaded = await loadModuleWithAliases('src/services/notificationService.js', {
  '@/utils/constants': constantsUrl,
})
const notifSvc = notifSvcLoaded.mod

const courseSvcLoaded = await loadModuleWithAliases('src/services/courseService.js', {
  '@/utils/constants': constantsUrl,
  '@/services/assignmentService': assignSvcLoaded.url,
})
const courseSvc = courseSvcLoaded.mod

const groupSvcLoaded = await loadModuleWithAliases('src/services/groupService.js', {
  '@/data/groups': groupDataLoaded.url,
  '@/utils/constants': constantsUrl,
})
const groupSvc = groupSvcLoaded.mod

const demoResetLoaded = await loadModuleWithAliases('src/utils/demoReset.js', {
  '@/utils/constants': constantsUrl,
})
const demoReset = demoResetLoaded.mod

const REF_NOW = new Date('2026-12-20T13:30:00+05:30').getTime()

beforeEach(() => {
  globalThis.window = {
    localStorage: createMemoryStorage(),
    sessionStorage: createMemoryStorage(),
  }
})

describe('Authentication & Remember Me Persistence', () => {
  it('seeds exactly 2 Admin users and 5 Student users', () => {
    assert.equal(ADMIN_USERS.length, 2)
    assert.equal(STUDENT_USERS.length, 5)
    assert.equal(SEEDED_USERS.length, 7)
  })

  it('validates login inputs and blocks cross-role sign-ins', async () => {
    const emptyEmail = await authSvc.authenticateMockUser({
      email: '',
      password: 'pw',
      role: ROLES.STUDENT,
    })
    assert.equal(emptyEmail.ok, false)
    assert.equal(emptyEmail.field, 'email')

    const badEmail = await authSvc.authenticateMockUser({
      email: 'not-an-email',
      password: 'pw',
      role: ROLES.STUDENT,
    })
    assert.equal(badEmail.ok, false)
    assert.equal(badEmail.field, 'email')

    const emptyPassword = await authSvc.authenticateMockUser({
      email: 'aarav.sharma@joineazy.edu',
      password: '',
      role: ROLES.STUDENT,
    })
    assert.equal(emptyPassword.ok, false)
    assert.equal(emptyPassword.field, 'password')

    const wrongPortal = await authSvc.authenticateMockUser({
      email: 'aarav.sharma@joineazy.edu',
      password: 'joineazy-demo',
      role: ROLES.ADMIN,
    })
    assert.equal(wrongPortal.ok, false)
    assert.equal(wrongPortal.field, 'form')
    assert.ok(wrongPortal.error.includes('Student Portal'))

    // Bug 7: seeded demo accounts must reject wrong passwords and accept joineazy-demo.
    const wrongSeededPw = await authSvc.authenticateMockUser({
      email: 'aarav.sharma@joineazy.edu',
      password: 'definitely-wrong-password',
      role: ROLES.STUDENT,
    })
    assert.equal(wrongSeededPw.ok, false)
    assert.equal(wrongSeededPw.field, 'form')

    const validSeeded = await authSvc.authenticateMockUser({
      email: 'aarav.sharma@joineazy.edu',
      password: 'joineazy-demo',
      role: ROLES.STUDENT,
    })
    assert.equal(validSeeded.ok, true)
    assert.equal(validSeeded.user.id, 'ST-2026-01')
    assert.equal(validSeeded.user.passwordHash, undefined)
  })

  it('persists to localStorage when Remember Me is true and sessionStorage when false', () => {
    const student = SEEDED_USERS.find((u) => u.id === 'ST-2026-01')
    const admin = SEEDED_USERS.find((u) => u.id === 'AD-01')

    authSvc.saveStoredSession(student, true)
    assert.ok(window.localStorage.getItem(STORAGE_KEYS.AUTH_SESSION))
    assert.equal(window.sessionStorage.getItem(STORAGE_KEYS.AUTH_SESSION), null)
    assert.equal(authSvc.loadStoredSession().id, 'ST-2026-01')

    authSvc.saveStoredSession(admin, false)
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.AUTH_SESSION), null)
    assert.ok(window.sessionStorage.getItem(STORAGE_KEYS.AUTH_SESSION))
    assert.equal(authSvc.loadStoredSession().id, 'AD-01')

    authSvc.clearStoredSession()
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.AUTH_SESSION), null)
    assert.equal(window.sessionStorage.getItem(STORAGE_KEYS.AUTH_SESSION), null)
    assert.equal(authSvc.loadStoredSession(), null)
  })

  it('recovers cleanly from corrupted session storage', () => {
    window.localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, '{invalid-json')
    assert.equal(authSvc.loadStoredSession(), null)
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.AUTH_SESSION), null)
  })

  it('validates registration, maps professor -> admin, prevents duplicates, and verifies passwords on login', async () => {
    const shortPw = await authSvc.registerMockUser({
      name: 'Riya Verma',
      email: 'riya@joineazy.edu',
      password: 'short',
      confirmPassword: 'short',
      role: 'student',
    })
    assert.equal(shortPw.ok, false)
    assert.equal(shortPw.field, 'password')

    const mismatch = await authSvc.registerMockUser({
      name: 'Riya Verma',
      email: 'riya@joineazy.edu',
      password: 'password123',
      confirmPassword: 'password456',
      role: 'student',
    })
    assert.equal(mismatch.ok, false)
    assert.equal(mismatch.field, 'confirmPassword')

    const dup = await authSvc.registerMockUser({
      name: 'Duplicate',
      email: 'aarav.sharma@joineazy.edu',
      password: 'password123',
      confirmPassword: 'password123',
      role: 'student',
    })
    assert.equal(dup.ok, false)
    assert.equal(dup.field, 'email')

    const stu = await authSvc.registerMockUser({
      name: 'Riya Verma',
      email: 'riya@joineazy.edu',
      password: 'password123',
      confirmPassword: 'password123',
      role: 'student',
    })
    assert.equal(stu.ok, true)
    assert.equal(stu.user.role, ROLES.STUDENT)
    assert.equal(stu.user.passwordHash, undefined)

    const prof = await authSvc.registerMockUser({
      name: 'Dr. Meera Iyer',
      email: 'meera@joineazy.edu',
      password: 'password123',
      confirmPassword: 'password123',
      role: 'professor',
    })
    assert.equal(prof.ok, true)
    assert.equal(prof.user.role, ROLES.ADMIN)

    const wrongPw = await authSvc.authenticateMockUser({
      email: 'riya@joineazy.edu',
      password: 'wrongpassword',
      role: 'student',
    })
    assert.equal(wrongPw.ok, false)

    const goodStudent = await authSvc.authenticateMockUser({
      email: 'riya@joineazy.edu',
      password: 'password123',
      role: 'student',
    })
    assert.equal(goodStudent.ok, true)

    const goodProf = await authSvc.authenticateMockUser({
      email: 'meera@joineazy.edu',
      password: 'password123',
      role: 'professor',
    })
    assert.equal(goodProf.ok, true)
    assert.equal(goodProf.user.role, ROLES.ADMIN)
  })

  it('issues simulated JWT-style tokens without passwords, rejects expired/tampered tokens, and keeps legacy sessions valid', () => {
    const student = SEEDED_USERS.find((u) => u.id === 'ST-2026-01')
    const token = authSvc.saveStoredSession(student, true)
    assert.equal(token.split('.').length, 3)

    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.AUTH_SESSION))
    assert.equal(raw.token, token)
    assert.equal(raw.password, undefined)
    assert.ok(authSvc.validateSimulatedToken(token))
    assert.equal(authSvc.validateSimulatedToken(`${token}tamper`), null)

    const expired = authSvc.createSimulatedToken(student, -1000)
    assert.equal(authSvc.validateSimulatedToken(expired), null)
    window.localStorage.setItem(
      STORAGE_KEYS.AUTH_SESSION,
      JSON.stringify({ token: expired, userId: student.id, role: student.role }),
    )
    assert.equal(authSvc.loadStoredSession(), null)
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.AUTH_SESSION), null)

    // Legacy Round 1 session without a token field still restores cleanly.
    window.localStorage.setItem(
      STORAGE_KEYS.AUTH_SESSION,
      JSON.stringify({ userId: student.id, role: student.role, rememberMe: true }),
    )
    assert.equal(authSvc.loadStoredSession().id, student.id)
  })
})

describe('Student & Admin Data Isolation', () => {
  it('reconciles seeded class totals to 15 Submitted, 6 Pending, 2 Overdue (23 slots)', () => {
    const subs = subSvc.loadSubmissionsMap()
    const ad1 = adminUtils.resolveAdminAssignments(
      SEEDED_ASSIGNMENTS,
      subs,
      'AD-01',
      usersById,
      REF_NOW,
    )
    const ad2 = adminUtils.resolveAdminAssignments(
      SEEDED_ASSIGNMENTS,
      subs,
      'AD-02',
      usersById,
      REF_NOW,
    )

    assert.deepEqual(ad1.map((a) => a.id).sort(), ['CS-401', 'CS-405', 'CS-412'])
    assert.deepEqual(ad2.map((a) => a.id).sort(), ['SE-302', 'SE-310'])

    const s1 = adminUtils.computeAdminDashboardStats(ad1, subs, usersById, REF_NOW)
    const s2 = adminUtils.computeAdminDashboardStats(ad2, subs, usersById, REF_NOW)

    assert.equal(s1.completionPercentage, 61.5)
    assert.equal(s2.completionPercentage, 70)
    assert.equal(s1.submitted + s2.submitted, 15)
    assert.equal(s1.pending + s2.pending, 6)
    assert.equal(s1.overdue + s2.overdue, 2)
  })

  it('shows students only assigned coursework sorted chronologically', () => {
    const subs = subSvc.loadSubmissionsMap()
    const aarav = assignUtils.resolveStudentAssignments(
      SEEDED_ASSIGNMENTS,
      subs,
      'ST-2026-01',
      usersById,
      REF_NOW,
    )
    const liam = assignUtils.resolveStudentAssignments(
      SEEDED_ASSIGNMENTS,
      subs,
      'ST-2026-03',
      usersById,
      REF_NOW,
    )

    assert.equal(liam.some((a) => a.id === 'CS-412'), false)
    assert.deepEqual(
      assignUtils
        .filterAndSortAssignments(aarav, { sortBy: SORT_OPTIONS.DUE_ASC })
        .map((a) => a.courseCode),
      ['SE-310', 'CS-405', 'CS-401', 'SE-302', 'CS-412'],
    )
  })
})

describe('Assignment CRUD & Submission Persistence', () => {
  it('propagates create, preserves submissions on edit, and purges records on delete', () => {
    let assigns = assignSvc.loadAssignmentsList()
    let subs = subSvc.loadSubmissionsMap()

    const created = {
      id: 'QA-501',
      courseCode: 'QA-501',
      title: 'Test Assignment',
      description: 'Test description',
      instructorId: 'AD-01',
      dueDate: '2027-01-15T23:59:00+05:30',
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02'],
      driveLinks: [{ label: 'Demo.pdf', url: null, isDemoPlaceholder: true }],
    }

    assigns = [...assigns, created]
    assignSvc.saveAssignmentsList(assigns)

    assert.equal(
      adminUtils
        .resolveAdminAssignments(assignSvc.loadAssignmentsList(), subs, 'AD-02', usersById, REF_NOW)
        .some((a) => a.id === 'QA-501'),
      false,
    )
    assert.equal(
      assignUtils
        .resolveStudentAssignments(assignSvc.loadAssignmentsList(), subs, 'ST-2026-03', usersById, REF_NOW)
        .some((a) => a.id === 'QA-501'),
      false,
    )

    const key = assignUtils.makeSubmissionKey('QA-501', 'ST-2026-01')
    subs = {
      ...subs,
      [key]: {
        submissionId: 'SUB-501-A1',
        assignmentId: 'QA-501',
        studentId: 'ST-2026-01',
        submittedAt: '2026-12-20T13:30:00+05:30',
        isLate: false,
        note: 'Initial note',
      },
    }
    subSvc.saveSubmissionsMap(subs)

    assignSvc.saveAssignmentsList(
      assignSvc.loadAssignmentsList().map((a) =>
        a.id === 'QA-501' ? { ...a, title: 'Test Assignment (Edited)' } : a,
      ),
    )

    const aaravView = assignUtils
      .resolveStudentAssignments(
        assignSvc.loadAssignmentsList(),
        subSvc.loadSubmissionsMap(),
        'ST-2026-01',
        usersById,
        REF_NOW,
      )
      .find((a) => a.id === 'QA-501')
    const mayaView = assignUtils
      .resolveStudentAssignments(
        assignSvc.loadAssignmentsList(),
        subSvc.loadSubmissionsMap(),
        'ST-2026-02',
        usersById,
        REF_NOW,
      )
      .find((a) => a.id === 'QA-501')

    assert.equal(aaravView.title, 'Test Assignment (Edited)')
    assert.equal(aaravView.status, ASSIGNMENT_STATUS.SUBMITTED)
    assert.equal(aaravView.submission.note, 'Initial note')
    assert.equal(mayaView.status, ASSIGNMENT_STATUS.PENDING)

    assignSvc.saveAssignmentsList(
      assignSvc.loadAssignmentsList().filter((a) => a.id !== 'QA-501'),
    )
    const prunedSubs = Object.fromEntries(
      Object.entries(subSvc.loadSubmissionsMap()).filter(
        ([, v]) => v.assignmentId !== 'QA-501',
      ),
    )
    subSvc.saveSubmissionsMap(prunedSubs)

    assert.equal(subSvc.loadSubmissionsMap()[key], undefined)
    assert.equal(
      assignSvc.loadAssignmentsList().some((a) => a.id === 'QA-501'),
      false,
    )
  })
})

describe('Deadline, Seed, Normalization & Reset Behaviour', () => {
  it('calculates calendar-day deadlines without timezone drift', () => {
    const now = new Date('2026-12-20T23:30:00+05:30').getTime()
    assert.equal(assignUtils.getRelativeDeadline('2026-12-19T23:59:00+05:30', ASSIGNMENT_STATUS.OVERDUE, now), 'Overdue')
    assert.equal(assignUtils.getRelativeDeadline('2026-12-20T23:59:00+05:30', ASSIGNMENT_STATUS.PENDING, now), 'Due today')
    assert.equal(assignUtils.getRelativeDeadline('2026-12-21T23:59:00+05:30', ASSIGNMENT_STATUS.PENDING, now), '1 day left')
    assert.equal(assignUtils.getRelativeDeadline('2026-12-22T23:59:00+05:30', ASSIGNMENT_STATUS.PENDING, now), '2 days left')
    assert.equal(assignUtils.getRelativeDeadline('2026-12-25T23:59:00+05:30', ASSIGNMENT_STATUS.PENDING, now), '5 days left')
    assert.equal(assignUtils.getRelativeDeadline('', ASSIGNMENT_STATUS.PENDING, now), '')
    assert.equal(assignUtils.getRelativeDeadline('not-a-date', ASSIGNMENT_STATUS.PENDING, now), '')
  })

  it('keeps Admin daysOverdue consistent with calendar-day comparison', () => {
    const now = new Date('2026-12-20T01:15:00+05:30').getTime()
    const overdueAssignment = [{
      id: 'OD-1',
      courseCode: 'OD-1',
      title: 'Overdue Check',
      description: '',
      instructorId: 'AD-01',
      dueDate: '2026-12-19T23:59:00+05:30',
      assignedStudentIds: ['ST-2026-01'],
      driveLinks: [],
    }]
    const resolved = adminUtils.resolveAdminAssignments(overdueAssignment, {}, 'AD-01', usersById, now)
    const stats = adminUtils.computeAdminDashboardStats(resolved, {}, usersById, now)
    assert.equal(stats.overdueFollowUps.length, 1)
    assert.equal(stats.overdueFollowUps[0].daysOverdue, 1)
  })

  it('handles month and year calendar boundaries', () => {
    const now = new Date('2026-12-31T12:00:00+05:30').getTime()
    assert.equal(assignUtils.getRelativeDeadline('2027-01-01T23:59:00+05:30', ASSIGNMENT_STATUS.PENDING, now), '1 day left')
    assert.equal(assignUtils.getRelativeDeadline('2026-12-30T23:59:00+05:30', ASSIGNMENT_STATUS.OVERDUE, now), 'Overdue')
  })

  it('creates stable relative seed dates and preserves refresh data', () => {
    let seeds = assignSvc.loadAssignmentsList()
    assert.equal(seeds.length, 6)
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION), '2')
    const firstDueDates = seeds.map((a) => a.dueDate)
    seeds = assignSvc.loadAssignmentsList()
    assert.deepEqual(seeds.map((a) => a.dueDate), firstDueDates)
  })

  it('migrates unmodified legacy seed dates without overwriting user-created or edited items', () => {
    const editedDue = '2027-03-10T23:59:00+05:30'
    const userDue = '2027-04-01T23:59:00+05:30'
    window.localStorage.setItem(
      STORAGE_KEYS.ASSIGNMENTS,
      JSON.stringify([
        {
          id: 'CS-401',
          courseCode: 'CS-401',
          title: 'Original Seed',
          instructorId: 'AD-01',
          dueDate: '2026-12-24T23:59:00+05:30',
          assignedStudentIds: ['ST-2026-01'],
        },
        {
          id: 'CS-405',
          courseCode: 'CS-405',
          title: 'Edited Seed',
          instructorId: 'AD-01',
          dueDate: editedDue,
          assignedStudentIds: ['ST-2026-01'],
        },
        {
          id: 'CUSTOM-9',
          courseCode: 'CUSTOM-9',
          title: 'Faculty Created',
          instructorId: 'AD-01',
          dueDate: userDue,
          assignedStudentIds: ['ST-2026-01'],
        },
      ]),
    )

    const migrated = assignSvc.loadAssignmentsList()
    const cs401 = migrated.find((a) => a.id === 'CS-401')
    const cs405 = migrated.find((a) => a.id === 'CS-405')
    const custom = migrated.find((a) => a.id === 'CUSTOM-9')

    assert.notEqual(cs401.dueDate, '2026-12-24T23:59:00+05:30')
    assert.equal(cs405.dueDate, editedDue)
    assert.equal(custom.dueDate, userDue)
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION), '2')
  })

  it('recovers from corrupted assignments JSON by persisting fresh relative seeds', () => {
    window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, '{not-valid-json')
    const recovered = assignSvc.loadAssignmentsList()
    assert.equal(recovered.length, 6)
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION), '2')
    const secondLoad = assignSvc.loadAssignmentsList()
    assert.deepEqual(secondLoad.map((a) => a.dueDate), recovered.map((a) => a.dueDate))
  })

  it('assigns unique deterministic IDs when normalized driveLinks share duplicate labels', () => {
    const normalized = assignSvc.normalizeAssignment({
      id: 'DUP-1',
      courseCode: 'DUP-1',
      title: 'Duplicate Link Labels',
      instructorId: 'AD-01',
      assignedStudentIds: ['ST-2026-01'],
      dueDate: '2027-02-01T23:59:00+05:30',
      driveLinks: [
        { label: 'Reference.pdf', url: null, isDemoPlaceholder: true },
        { label: 'Reference.pdf', url: null, isDemoPlaceholder: true },
      ],
    })
    assert.equal(normalized.driveLinks.length, 2)
    assert.notEqual(normalized.driveLinks[0].id, normalized.driveLinks[1].id)
  })

  it('normalizes legacy assignments and preserves existing submissions', () => {
    const legacy = [{
      id: 'LEGACY-1',
      courseCode: 'LEGACY',
      title: 'Legacy Assignment',
      instructorId: 'AD-01',
      assignedStudentIds: ['ST-2026-01'],
      dueDate: '2027-02-01T23:59:00+05:30',
    }]
    assignSvc.saveAssignmentsList(legacy)
    const normalized = assignSvc.loadAssignmentsList()[0]
    assert.deepEqual(normalized.driveLinks, [])
    assert.deepEqual(normalized.rubric, [])
    assert.equal(normalized.description, '')

    const subs = subSvc.loadSubmissionsMap()
    assignSvc.saveAssignmentsList(normalized ? [normalized] : [])
    assert.equal(subSvc.loadSubmissionsMap()[Object.keys(subs)[0]], subs[Object.keys(subs)[0]])
  })

  it('reset demo data clears only Joineazy keys and preserves unrelated storage', () => {
    window.localStorage.setItem('unrelated_key', 'keep')
    for (const key of Object.values(STORAGE_KEYS)) {
      window.localStorage.setItem(key, 'test')
    }
    window.sessionStorage.setItem(STORAGE_KEYS.AUTH_SESSION, 'session-test')
    demoReset.resetDemoData()
    assert.equal(window.localStorage.getItem('unrelated_key'), 'keep')
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.ASSIGNMENTS), null)
    assert.equal(window.sessionStorage.getItem(STORAGE_KEYS.AUTH_SESSION), null)
  })
})

describe('Security, Validation, Theme, Accessibility & Deployment Checks', () => {
  it('neutralizes spreadsheet formula injection and escapes quotes in CSV cells', () => {
    assert.equal(adminUtils.escapeCsvCell('=CMD|"/C calc"!A0'), `"'=CMD|""/C calc""!A0"`)
    assert.equal(adminUtils.escapeCsvCell('+1+2'), `"'+1+2"`)
    assert.equal(adminUtils.escapeCsvCell('-2+3'), `"'-2+3"`)
    assert.equal(adminUtils.escapeCsvCell('@SUM(A1:A2)'), `"'@SUM(A1:A2)"`)
    assert.equal(adminUtils.escapeCsvCell('\t=1+1'), `"'\t=1+1"`)
    assert.equal(adminUtils.escapeCsvCell('\r=1+1'), `"'\r=1+1"`)
    assert.equal(adminUtils.escapeCsvCell('She said "ok"'), `"She said ""ok"""`)
  })

  it('rejects fabricated Google Drive URLs and accepts valid HTTPS share links', () => {
    assert.equal(
      assignUtils.isValidGoogleDriveUrl('https://drive.google.com/file/d/joineazy-cs401-spec/view'),
      false,
    )
    assert.equal(
      assignUtils.isValidGoogleDriveUrl('http://drive.google.com/file/d/1AbCdEfGh/view'),
      false,
    )
    assert.equal(
      assignUtils.isValidGoogleDriveUrl('https://drive.google.com/file/d/1AbCdEfGhIjK/view?usp=sharing'),
      true,
    )
    assert.equal(
      assignUtils.isValidGoogleDriveUrl('https://docs.google.com/document/d/1AbCdEfGhIjK/edit'),
      true,
    )
  })

  it('validates all seeded assignment Drive URLs as HTTPS Google Drive or Docs links', () => {
    const allLinks = SEEDED_ASSIGNMENTS.flatMap((a) => a.driveLinks)
    assert.ok(allLinks.length >= 5)
    for (const link of allLinks) {
      assert.equal(link.isDemoPlaceholder, false)
      assert.equal(assignUtils.isValidGoogleDriveUrl(link.url), true, `Invalid URL: ${link.url}`)
    }
  })

  it('configures dark theme tokens, pre-paint bootstrap, print isolation, and Vercel SPA rewrite', () => {
    assert.equal(STORAGE_KEYS.THEME, 'joineazy_theme_v1')
    assert.equal(THEMES.DARK, 'dark')
    assert.equal(THEMES.LIGHT, 'light')

    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
    assert.ok(html.includes('joineazy_theme_v1'))
    assert.ok(html.includes('data-theme'))

    const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8')
    assert.ok(css.includes('[data-theme="dark"]'))
    assert.ok(css.includes('@media print'))
    assert.ok(css.includes('.je-print-receipt'))
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))

    const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'))
    assert.deepEqual(vercel.rewrites, [{ source: '/(.*)', destination: '/index.html' }])
  })

  it('meets WCAG AA (>= 4.5:1) contrast for text-ash in both Light and Dark themes', () => {
    assert.ok(contrastRatio('#646973', '#faf9f6') >= 4.5, 'Light ash on ivory')
    assert.ok(contrastRatio('#646973', '#ffffff') >= 4.5, 'Light ash on white')
    assert.ok(contrastRatio('#95a29b', '#111614') >= 4.5, 'Dark ash on canvas')
    assert.ok(contrastRatio('#95a29b', '#18211e') >= 4.5, 'Dark ash on card')
    assert.ok(contrastRatio('#f2f0eb', '#18211e') >= 7.0, 'Dark primary text AAA')
  })

  it('persists student-targeted notifications in localStorage and recovers from corruption', () => {
    assert.equal(STORAGE_KEYS.NOTIFICATIONS, 'joineazy_notifications_v1')
    assert.deepEqual(notifSvc.loadNotifications(), [])

    const saved = [
      {
        id: 'notif-1',
        recipientId: 'ST-2026-03',
        senderId: 'AD-01',
        senderName: 'Dr. Ananya Rao',
        assignmentId: 'CS-405',
        courseCode: 'CS-405',
        title: 'Overdue Assignment Reminder',
        message: 'CS-405 is overdue.',
        createdAt: '2026-12-20T14:10:00+05:30',
        read: false,
      },
    ]
    notifSvc.saveNotifications(saved)

    const loaded = notifSvc.loadNotifications()
    assert.equal(loaded.length, 1)
    assert.equal(loaded.filter((n) => n.recipientId === 'ST-2026-03').length, 1)
    assert.equal(loaded.filter((n) => n.recipientId === 'ST-2026-01').length, 0)

    window.localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, '{broken-json')
    assert.deepEqual(notifSvc.loadNotifications(), [])
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS), null)
  })
})

describe('Course Management & Additive Migration', () => {
  it('migrates one course per unique courseCode, preserves assignments/submissions, and is idempotent', () => {
    const subsBefore = subSvc.loadSubmissionsMap()
    const assignments = assignSvc.loadAssignmentsList()

    const firstPass = courseSvc.migrateCoursesFromAssignments([], assignments)
    assert.equal(firstPass.courses.length, 5)
    assert.equal(firstPass.coursesChanged, true)
    assert.equal(firstPass.assignmentsChanged, true)

    // Every assignment gains courseId while keeping original courseCode & title intact.
    for (const asgn of firstPass.assignments) {
      const matched = firstPass.courses.find((c) => c.id === asgn.courseId)
      assert.ok(matched)
      assert.equal(matched.code, asgn.courseCode)
      assert.equal(matched.instructorId, asgn.instructorId)
    }

    // Running migration a second time creates zero duplicates or changes.
    const secondPass = courseSvc.migrateCoursesFromAssignments(
      firstPass.courses,
      firstPass.assignments,
    )
    assert.equal(secondPass.courses.length, 5)
    assert.equal(secondPass.coursesChanged, false)
    assert.equal(secondPass.assignmentsChanged, false)
    assert.deepEqual(subSvc.loadSubmissionsMap(), subsBefore)
  })

  it('persists courses, rejects duplicate codes, and scopes visibility to Professor and enrolled Students', () => {
    const initial = courseSvc.migrateCoursesFromAssignments([], SEEDED_ASSIGNMENTS).courses
    courseSvc.saveCoursesList(initial)

    const loaded = courseSvc.loadCoursesList()
    assert.equal(loaded.length, 5)

    // Duplicate course code validation (case-insensitive).
    const dupCheck = courseSvc.validateCourseForm(
      { code: 'cs-401', title: 'Duplicate Course', term: 'Fall 2026' },
      loaded,
    )
    assert.equal(dupCheck.isValid, false)
    assert.ok(dupCheck.errors.code)

    // Professor ownership scoping.
    assert.equal(loaded.filter((c) => c.instructorId === 'AD-01').length, 3)
    assert.equal(loaded.filter((c) => c.instructorId === 'AD-02').length, 2)

    // Student enrolment visibility (CS-412 excludes Liam ST-2026-03).
    assert.equal(loaded.filter((c) => c.enrolledStudentIds.includes('ST-2026-01')).length, 5)
    assert.equal(loaded.filter((c) => c.enrolledStudentIds.includes('ST-2026-03')).length, 4)
    assert.equal(loaded.filter((c) => c.enrolledStudentIds.includes('ST-2026-99')).length, 0)
  })

  it('resolves newly registered users cleanly via getAllUsers without exposing passwordHash', async () => {
    const reg = await authSvc.registerMockUser({
      name: 'Dr. Meera Iyer',
      email: 'meera.course@joineazy.edu',
      password: 'password123',
      confirmPassword: 'password123',
      role: 'professor',
    })
    assert.equal(reg.ok, true)
    const all = authSvc.getAllUsers()
    const found = all.find((u) => u.id === reg.user.id)
    assert.ok(found)
    assert.equal(found.role, ROLES.ADMIN)
    assert.equal(found.passwordHash, undefined)
  })
})

describe('Professor Course-Specific Assignment Management', () => {
  it('validates OneDrive/SharePoint URLs while preserving Google Drive compatibility', () => {
    assert.equal(assignUtils.isValidOneDriveUrl('https://onedrive.live.com/view.aspx?id=123'), true)
    assert.equal(assignUtils.isValidOneDriveUrl('https://1drv.ms/b/s!AbCdEfGh'), true)
    assert.equal(assignUtils.isValidOneDriveUrl('https://uni.sharepoint.com/:b:/s/course/doc'), true)
    assert.equal(assignUtils.isValidOneDriveUrl('http://1drv.ms/b/s!AbCdEfGh'), false)
    assert.equal(assignUtils.isValidOneDriveUrl('https://example.com/file.pdf'), false)
    assert.equal(assignUtils.getResourceProvider('https://1drv.ms/b/s!AbCdEfGh'), 'onedrive')
    assert.equal(
      assignUtils.getResourceProvider('https://docs.google.com/document/d/1AbCdEfGh/edit'),
      'gdrive',
    )
    assert.equal(
      assignUtils.isValidResourceUrl('https://drive.google.com/file/d/1AbCdEfGh/view'),
      true,
    )
  })

  it('validates course assignment form fields and preserves backward-compatible normalization', () => {
    const invalid = adminUtils.validateCourseAssignmentForm({
      title: '',
      description: '',
      deadlineDate: '',
      deadlineTime: '',
      oneDriveLink: 'https://example.com/not-onedrive',
      submissionType: 'individual',
    })
    assert.equal(invalid.isValid, false)
    assert.ok(invalid.errors.title)
    assert.ok(invalid.errors.description)
    assert.ok(invalid.errors.deadlineDate)
    assert.ok(invalid.errors.deadlineTime)
    assert.ok(invalid.errors.oneDriveLink)

    const valid = adminUtils.validateCourseAssignmentForm({
      title: 'Distributed Lock Lab',
      description: 'Submit simulation results.',
      deadlineDate: '2027-01-20',
      deadlineTime: '17:30',
      oneDriveLink: 'https://1drv.ms/u/s!DemoLink123',
      submissionType: 'group',
    })
    assert.equal(valid.isValid, true)

    const legacyNorm = assignSvc.normalizeAssignment({
      id: 'OLD-1',
      courseCode: 'OLD-1',
      title: 'Legacy Item',
      instructorId: 'AD-01',
      assignedStudentIds: ['ST-2026-01'],
      dueDate: '2027-01-20T23:59:00+05:30',
    })
    assert.equal(legacyNorm.submissionType, 'individual')
    assert.equal(legacyNorm.oneDriveLink, '')
  })

  it('filters assignments by courseId and Professor ownership while preserving submissions on edit', () => {
    const courses = courseSvc.migrateCoursesFromAssignments([], assignSvc.loadAssignmentsList()).courses
    const cs401 = courses.find((c) => c.code === 'CS-401')
    const se310 = courses.find((c) => c.code === 'SE-310')
    assert.ok(cs401 && se310)

    const subs = subSvc.loadSubmissionsMap()
    const key = assignUtils.makeSubmissionKey('CS-401', 'ST-2026-02')
    assert.ok(subs[key])

    const updatedList = assignSvc.loadAssignmentsList().map((a) =>
      a.id === 'CS-401'
        ? { ...a, courseId: cs401.id, title: 'CS-401 Edited', submissionType: 'group', oneDriveLink: 'https://1drv.ms/u/s!Updated' }
        : a,
    )
    assignSvc.saveAssignmentsList(updatedList)

    const ad1Cs401 = adminUtils
      .resolveAdminAssignments(assignSvc.loadAssignmentsList(), subs, 'AD-01', usersById, REF_NOW)
      .filter((a) => a.courseId === cs401.id)
    const ad2Cs401 = adminUtils
      .resolveAdminAssignments(assignSvc.loadAssignmentsList(), subs, 'AD-02', usersById, REF_NOW)
      .filter((a) => a.courseId === cs401.id)

    const ad1Cs401Edited = ad1Cs401.find((a) => a.id === 'CS-401')

    assert.equal(ad1Cs401.length, 2)
    assert.ok(ad1Cs401Edited)
    assert.equal(ad1Cs401Edited.title, 'CS-401 Edited')
    assert.equal(ad1Cs401Edited.submissionType, 'group')
    assert.ok(ad1Cs401.some((a) => a.id === 'CS-401-GRP'))
    assert.equal(ad2Cs401.length, 0)
    assert.equal(subSvc.loadSubmissionsMap()[key].submissionId, subs[key].submissionId)
  })
})

describe('Student Course Navigation & Exact Deadline Parity', () => {
  it('enforces enrolment visibility and scopes course assignments to enrolled students', () => {
    const assignments = assignSvc.loadAssignmentsList()
    const courses = courseSvc.migrateCoursesFromAssignments([], assignments).courses
    const cs412 = courses.find((c) => c.code === 'CS-412')

    // Aarav (ST-2026-01) is enrolled in CS-412; Liam (ST-2026-03) is not.
    assert.equal(cs412.enrolledStudentIds.includes('ST-2026-01'), true)
    assert.equal(cs412.enrolledStudentIds.includes('ST-2026-03'), false)

    const aaravCs412 = assignUtils
      .resolveStudentAssignments(
        assignments.map((a) => (a.code === 'CS-412' || a.courseCode === 'CS-412' ? { ...a, courseId: cs412.id } : a)),
        subSvc.loadSubmissionsMap(),
        'ST-2026-01',
        usersById,
        REF_NOW,
      )
      .filter((a) => a.courseId === cs412.id)
    assert.equal(aaravCs412.length, 1)
  })

  it('uses exact deadline timestamp for Overdue status matching isLate calculation', () => {
    const morningDue = {
      id: 'TIME-1',
      dueDate: '2026-12-23T10:00:00+05:30',
      assignedStudentIds: ['ST-2026-01'],
    }
    const beforeDue = new Date('2026-12-23T09:30:00+05:30').getTime()
    const afterDue = new Date('2026-12-23T11:30:00+05:30').getTime()

    assert.equal(
      assignUtils.getAssignmentStatusForStudent(morningDue, null, beforeDue),
      ASSIGNMENT_STATUS.PENDING,
    )
    assert.equal(
      assignUtils.getAssignmentStatusForStudent(morningDue, null, afterDue),
      ASSIGNMENT_STATUS.OVERDUE,
    )
  })

  it('persists individual acknowledgements by assignmentId::studentId without affecting other students', () => {
    const keyA = assignUtils.makeSubmissionKey('CS-401', 'ST-2026-01')
    const keyB = assignUtils.makeSubmissionKey('CS-401', 'ST-2026-03')
    const subs = subSvc.loadSubmissionsMap()
    const ts = '2026-12-23T13:55:00.000Z'

    const next = {
      ...subs,
      [keyA]: {
        submissionId: 'SUB-401-0199',
        assignmentId: 'CS-401',
        studentId: 'ST-2026-01',
        submittedAt: ts,
        isLate: false,
        note: '',
      },
    }
    subSvc.saveSubmissionsMap(next)

    const reloaded = subSvc.loadSubmissionsMap()
    assert.equal(reloaded[keyA].submittedAt, ts)
    assert.equal(reloaded[keyB], undefined)
  })
})

describe('Course-Specific Group Management', () => {
  it('creates a group making creator the leader and persists membership', () => {
    const course = {
      id: 'course-cs-401',
      code: 'CS-401',
      enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
    }
    const created = groupSvc.createGroupRecord({
      groups: [],
      course,
      studentId: 'ST-2026-01',
      name: 'Team Raft Alpha',
    })
    assert.equal(created.ok, true)
    assert.equal(created.group.leaderId, 'ST-2026-01')
    assert.deepEqual(created.group.memberIds, ['ST-2026-01'])

    groupSvc.saveGroupsList(created.groups)
    const loaded = groupSvc.loadGroupsList()
    assert.equal(loaded.length, 1)
    assert.equal(loaded[0].courseId, 'course-cs-401')
  })

  it('allows enrolled students to join and blocks duplicate/multiple group membership per course', () => {
    const course = {
      id: 'course-cs-401',
      code: 'CS-401',
      enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
    }
    const g1 = groupSvc.createGroupRecord({ groups: [], course, studentId: 'ST-2026-01', name: 'Alpha' })
    const g2 = groupSvc.createGroupRecord({ groups: g1.groups, course, studentId: 'ST-2026-02', name: 'Beta' })

    const joined = groupSvc.joinGroupRecord({
      groups: g2.groups,
      course,
      groupId: g1.group.id,
      studentId: 'ST-2026-03',
    })
    assert.equal(joined.ok, true)
    assert.deepEqual(joined.group.memberIds, ['ST-2026-01', 'ST-2026-03'])

    // Prevent joining same group twice.
    const dupJoin = groupSvc.joinGroupRecord({
      groups: joined.groups,
      course,
      groupId: g1.group.id,
      studentId: 'ST-2026-03',
    })
    assert.equal(dupJoin.ok, false)

    // Prevent joining a second group in the same course.
    const secondJoin = groupSvc.joinGroupRecord({
      groups: joined.groups,
      course,
      groupId: g2.group.id,
      studentId: 'ST-2026-03',
    })
    assert.equal(secondJoin.ok, false)

    // Prevent creating another group while already in one.
    const secondCreate = groupSvc.createGroupRecord({
      groups: joined.groups,
      course,
      studentId: 'ST-2026-03',
      name: 'Gamma',
    })
    assert.equal(secondCreate.ok, false)
  })

  it('prevents unenrolled students and cross-course group joins', () => {
    const courseA = { id: 'course-cs-401', enrolledStudentIds: ['ST-2026-01'] }
    const courseB = { id: 'course-cs-412', enrolledStudentIds: ['ST-2026-02'] }

    const unenrolledCreate = groupSvc.createGroupRecord({
      groups: [],
      course: courseA,
      studentId: 'ST-2026-99',
      name: 'Outsiders',
    })
    assert.equal(unenrolledCreate.ok, false)

    const validGroup = groupSvc.createGroupRecord({
      groups: [],
      course: courseA,
      studentId: 'ST-2026-01',
      name: 'Course A Team',
    })
    const crossJoin = groupSvc.joinGroupRecord({
      groups: validGroup.groups,
      course: courseB,
      groupId: validGroup.group.id,
      studentId: 'ST-2026-02',
    })
    assert.equal(crossJoin.ok, false)
  })
})

describe('Group Submission Acknowledgement', () => {
  it('lets only the group leader acknowledge, stores one shared record, blocks duplicates, and flags late submissions', () => {
    const groupAssignment = {
      id: 'GRP-ASGN-1',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      title: 'Team Raft Report',
      dueDate: '2026-12-23T12:00:00+05:30',
      submissionType: 'group',
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
    }
    const group = {
      id: 'grp-course-cs-401-1',
      courseId: 'course-cs-401',
      name: 'Team Alpha',
      leaderId: 'ST-2026-01',
      memberIds: ['ST-2026-01', 'ST-2026-02'],
    }

    const beforeDue = new Date('2026-12-23T10:00:00+05:30').getTime()
    const afterDue = new Date('2026-12-23T13:00:00+05:30').getTime()

    // Non-leader member cannot acknowledge.
    const memberAttempt = assignUtils.acknowledgeGroupSubmissionRecord({
      assignment: groupAssignment,
      group,
      studentId: 'ST-2026-02',
      submissionsByKey: {},
      nowMs: beforeDue,
    })
    assert.equal(memberAttempt.ok, false)

    // Non-member cannot acknowledge.
    const outsiderAttempt = assignUtils.acknowledgeGroupSubmissionRecord({
      assignment: groupAssignment,
      group,
      studentId: 'ST-2026-03',
      submissionsByKey: {},
      nowMs: beforeDue,
    })
    assert.equal(outsiderAttempt.ok, false)

    // Group from wrong course cannot acknowledge.
    const wrongCourse = assignUtils.acknowledgeGroupSubmissionRecord({
      assignment: groupAssignment,
      group: { ...group, courseId: 'course-other' },
      studentId: 'ST-2026-01',
      submissionsByKey: {},
      nowMs: beforeDue,
    })
    assert.equal(wrongCourse.ok, false)

    // Leader acknowledges on time -> one shared record under assignmentId::group::groupId.
    const okAck = assignUtils.acknowledgeGroupSubmissionRecord({
      assignment: groupAssignment,
      group,
      studentId: 'ST-2026-01',
      submissionsByKey: {},
      nowMs: beforeDue,
    })
    assert.equal(okAck.ok, true)
    assert.equal(okAck.key, 'GRP-ASGN-1::group::grp-course-cs-401-1')
    assert.equal(okAck.submission.submittedBy, 'ST-2026-01')
    assert.equal(okAck.submission.isLate, false)
    subSvc.saveSubmissionsMap(okAck.submissionsByKey)

    // Both leader and member read the exact same shared record after reload.
    const reloaded = subSvc.loadSubmissionsMap()
    assert.equal(
      reloaded[assignUtils.makeGroupSubmissionKey(groupAssignment.id, group.id)].submittedAt,
      okAck.submission.submittedAt,
    )

    // Duplicate acknowledgement is prevented.
    const dupAck = assignUtils.acknowledgeGroupSubmissionRecord({
      assignment: groupAssignment,
      group,
      studentId: 'ST-2026-01',
      submissionsByKey: reloaded,
      nowMs: afterDue,
    })
    assert.equal(dupAck.ok, false)
    assert.equal(dupAck.duplicate, true)

    // Late acknowledgement after deadline is flagged isLate: true.
    const lateAck = assignUtils.acknowledgeGroupSubmissionRecord({
      assignment: groupAssignment,
      group: { ...group, id: 'grp-course-cs-401-2', leaderId: 'ST-2026-03', memberIds: ['ST-2026-03'] },
      studentId: 'ST-2026-03',
      submissionsByKey: reloaded,
      nowMs: afterDue,
    })
    assert.equal(lateAck.ok, true)
    assert.equal(lateAck.submission.isLate, true)
  })
})

describe('Professor Submission Monitoring', () => {
  it('computes Individual counts, percentage, and Late status strictly from assignedStudentIds', () => {
    const assignment = {
      id: 'MON-IND',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      title: 'Individual Audit',
      dueDate: '2026-12-23T12:00:00+05:30',
      submissionType: 'individual',
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
    }
    const submissionsByKey = {
      'MON-IND::ST-2026-01': {
        submissionId: 'SUB-1',
        assignmentId: 'MON-IND',
        studentId: 'ST-2026-01',
        submittedAt: '2026-12-23T11:00:00+05:30',
        isLate: false,
      },
      'MON-IND::ST-2026-02': {
        submissionId: 'SUB-2',
        assignmentId: 'MON-IND',
        studentId: 'ST-2026-02',
        submittedAt: '2026-12-23T14:00:00+05:30',
        isLate: true,
      },
      // Unassigned student submission must not affect totals.
      'MON-IND::ST-2026-05': {
        submissionId: 'SUB-5',
        assignmentId: 'MON-IND',
        studentId: 'ST-2026-05',
        submittedAt: '2026-12-23T10:00:00+05:30',
        isLate: false,
      },
    }
    const mon = adminUtils.buildProfessorAssignmentMonitoring(assignment, {
      groups: [],
      usersById,
      submissionsByKey,
      nowMs: new Date('2026-12-23T13:00:00+05:30').getTime(),
    })

    assert.equal(mon.mode, 'individual')
    assert.equal(mon.total, 3)
    assert.equal(mon.submittedCount, 2)
    assert.equal(mon.pendingCount, 1)
    assert.equal(mon.percentage, 67)
    assert.equal(mon.submitted.find((s) => s.studentId === 'ST-2026-02').timingLabel, 'Late')
    assert.equal(mon.submitted.find((s) => s.studentId === 'ST-2026-01').timingLabel, 'On-time')
    assert.equal(mon.pending[0].studentId, 'ST-2026-03')
  })

  it('computes Group counts excluding unrelated and cross-course groups, includes ungrouped students, and flags Late status', () => {
    const assignment = {
      id: 'MON-GRP',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      title: 'Group Raft',
      dueDate: '2026-12-23T12:00:00+05:30',
      submissionType: 'group',
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03', 'ST-2026-04', 'ST-2026-05'],
    }
    const groups = [
      { id: 'g1', courseId: 'course-cs-401', name: 'Alpha', leaderId: 'ST-2026-01', memberIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'] },
      // Group in another course must be excluded.
      { id: 'g4', courseId: 'course-se-310', name: 'OtherCourse', leaderId: 'ST-2026-04', memberIds: ['ST-2026-04'] },
    ]
    const submissionsByKey = {
      'MON-GRP::group::g1': {
        submissionId: 'SUB-G1',
        assignmentId: 'MON-GRP',
        groupId: 'g1',
        submittedBy: 'ST-2026-01',
        submittedAt: '2026-12-23T13:30:00+05:30',
        isLate: true,
      },
    }
    const mon = adminUtils.buildProfessorAssignmentMonitoring(assignment, {
      groups,
      usersById,
      submissionsByKey,
      nowMs: new Date('2026-12-23T14:00:00+05:30').getTime(),
    })

    // 5 assigned: 3 in acknowledged Group Alpha (1 unit) + 2 ungrouped (2 pending units) => 1/3 = 33%.
    assert.equal(mon.mode, 'group')
    assert.equal(mon.total, 3)
    assert.equal(mon.submittedCount, 1)
    assert.equal(mon.pendingCount, 2)
    assert.equal(mon.ungroupedCount, 2)
    assert.equal(mon.percentage, 33)
    assert.equal(mon.submitted[0].name, 'Alpha')
    assert.equal(mon.submitted[0].timingLabel, 'Late')
    assert.equal(
      mon.pending.every((e) => e.entryType === 'ungrouped' && e.pendingLabel === 'Not in a group – pending group formation'),
      true,
    )

    // Bug 2 + Priority 2/3: separate ACTUAL student counts (5 total, 3 submitted)
    // from GROUP submission units (3 total, 1 submitted = 33%).
    const resolved = adminUtils.resolveAdminAssignments(
      [{ ...assignment, instructorId: 'AD-01' }],
      submissionsByKey,
      'AD-01',
      usersById,
      new Date('2026-12-23T14:00:00+05:30').getTime(),
      groups,
    )
    assert.equal(resolved[0].assignedCount, 5)
    assert.equal(resolved[0].submittedCount, 3)
    assert.equal(resolved[0].submissionUnitSubmitted, 1)
    assert.equal(resolved[0].submissionUnitTotal, 3)
    assert.equal(resolved[0].completionPercentage, 33)

    const dashStats = adminUtils.computeAdminDashboardStats(
      resolved,
      submissionsByKey,
      usersById,
      new Date('2026-12-23T14:00:00+05:30').getTime(),
      groups,
    )
    assert.equal(dashStats.totalSlots, 5)
    assert.equal(dashStats.submitted, 3)
    assert.equal(dashStats.groupUnitsSubmitted, 1)
    assert.equal(dashStats.groupUnitsTotal, 3)
  })

  it('handles empty Individual/Group assignments without division-by-zero and respects Professor ownership', () => {
    const emptyInd = adminUtils.buildProfessorAssignmentMonitoring(
      { id: 'E1', submissionType: 'individual', assignedStudentIds: [], dueDate: '2027-01-01T00:00:00Z' },
      { groups: [], usersById, submissionsByKey: {} },
    )
    const emptyGrp = adminUtils.buildProfessorAssignmentMonitoring(
      { id: 'E2', courseId: 'course-cs-401', submissionType: 'group', assignedStudentIds: ['ST-2026-01'], dueDate: '2027-01-01T00:00:00Z' },
      { groups: [], usersById, submissionsByKey: {} },
    )
    assert.equal(emptyInd.percentage, 0)
    // Bug 4: 1 ungrouped assigned student with 0 groups MUST appear as 0/1 (0%) pending!
    assert.equal(emptyGrp.total, 1)
    assert.equal(emptyGrp.pendingCount, 1)
    assert.equal(emptyGrp.ungroupedCount, 1)
    assert.equal(emptyGrp.percentage, 0)

    const ad1Owned = adminUtils.resolveAdminAssignments(SEEDED_ASSIGNMENTS, {}, 'AD-01', usersById, REF_NOW)
    const ad2Owned = adminUtils.resolveAdminAssignments(SEEDED_ASSIGNMENTS, {}, 'AD-02', usersById, REF_NOW)
    assert.equal(ad1Owned.some((a) => a.instructorId === 'AD-02'), false)
    assert.equal(ad2Owned.some((a) => a.instructorId === 'AD-01'), false)
  })
})

describe('Round 2 Critical Bug Fix Regressions (Bugs 1–8)', () => {
  it('reflects group acknowledgement immediately across Student views and Students roster (Bugs 1 & 2)', () => {
    const assignment = {
      id: 'GRP-SYNC',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      title: 'Shared Sync Test',
      description: 'desc',
      instructorId: 'AD-01',
      dueDate: '2027-02-01T23:59:00+05:30',
      submissionType: 'group',
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
      driveLinks: [],
    }
    const groups = [
      { id: 'g-sync', courseId: 'course-cs-401', name: 'Sync Team', leaderId: 'ST-2026-01', memberIds: ['ST-2026-01', 'ST-2026-02'] },
    ]
    const submissions = {
      'GRP-SYNC::group::g-sync': {
        submissionId: 'SUB-SYNC',
        assignmentId: 'GRP-SYNC',
        groupId: 'g-sync',
        submittedBy: 'ST-2026-01',
        submittedAt: '2026-12-23T10:00:00+05:30',
        isLate: false,
      },
    }

    // Both leader (01) and member (02) see Submitted + leader name; ungrouped (03) sees Pending.
    const leaderView = assignUtils.resolveStudentAssignments([assignment], submissions, 'ST-2026-01', usersById, REF_NOW, groups)[0]
    const memberView = assignUtils.resolveStudentAssignments([assignment], submissions, 'ST-2026-02', usersById, REF_NOW, groups)[0]
    const ungroupedView = assignUtils.resolveStudentAssignments([assignment], submissions, 'ST-2026-03', usersById, REF_NOW, groups)[0]
    assert.equal(leaderView.status, ASSIGNMENT_STATUS.SUBMITTED)
    assert.equal(memberView.status, ASSIGNMENT_STATUS.SUBMITTED)
    assert.equal(memberView.acknowledgedByName, 'Aarav Sharma')
    assert.equal(ungroupedView.status, ASSIGNMENT_STATUS.PENDING)

    // Professor Students roster reflects group acknowledgement accurately.
    const roster = adminUtils.computeStudentRosterStats(
      [assignment],
      STUDENT_USERS.slice(0, 3),
      submissions,
      REF_NOW,
      groups,
    )
    assert.equal(roster.find((r) => r.student.id === 'ST-2026-01').submitted, 1)
    assert.equal(roster.find((r) => r.student.id === 'ST-2026-02').submitted, 1)
    assert.equal(roster.find((r) => r.student.id === 'ST-2026-03').pending, 1)
  })

  it('upgrades legacy assignment-derived course titles safely and preserves custom titles (Bug 6)', () => {
    const legacyCourses = [
      { id: 'course-cs-401', code: 'CS-401', title: 'Distributed Consensus Lab Report', term: 'Fall 2026', instructorId: 'AD-01', enrolledStudentIds: ['ST-2026-01'] },
      { id: 'course-se-310', code: 'SE-310', title: 'Professor Custom Title', term: 'Fall 2026', instructorId: 'AD-02', enrolledStudentIds: ['ST-2026-02'] },
    ]
    const migrated = courseSvc.migrateCoursesFromAssignments(legacyCourses, SEEDED_ASSIGNMENTS)
    const cs401 = migrated.courses.find((c) => c.code === 'CS-401')
    const se310 = migrated.courses.find((c) => c.code === 'SE-310')

    assert.equal(cs401.title, 'Distributed Systems')
    assert.equal(se310.title, 'Professor Custom Title')
    assert.deepEqual(cs401.enrolledStudentIds, ['ST-2026-01'])

    // Idempotent second pass.
    const second = courseSvc.migrateCoursesFromAssignments(migrated.courses, migrated.assignments)
    assert.equal(second.coursesChanged, false)
  })

  it('validates OneDrive & submissionType inside the unified AssignmentFormDrawer validator (Bug 3)', () => {
    const bad = adminUtils.validateAssignmentForm({
      courseCode: 'CS-401',
      title: 'Lab',
      description: 'Desc',
      dueDate: '2027-01-10T18:00',
      oneDriveLink: 'https://invalid.example.com/file',
      submissionType: 'group',
      assignedStudentIds: ['ST-2026-01'],
      driveLinks: [],
    })
    assert.equal(bad.isValid, false)
    assert.ok(bad.errors.oneDriveLink)

    const good = adminUtils.validateAssignmentForm({
      courseCode: 'CS-401',
      title: 'Lab',
      description: 'Desc',
      dueDate: '2027-01-10T18:00',
      oneDriveLink: 'https://1drv.ms/b/s!ValidDemo',
      submissionType: 'group',
      assignedStudentIds: ['ST-2026-01'],
      driveLinks: [],
    })
    assert.equal(good.isValid, true)
  })

  it('handles mixed assigned/non-assigned group members and course with zero enrolled students (edge cases)', () => {
    const assignment = {
      id: 'MIX-1',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      dueDate: '2027-01-10T18:00:00Z',
      submissionType: 'group',
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02'],
    }
    const groups = [
      // Contains 1 assigned student (01) and 1 non-assigned student (05) — still eligible!
      { id: 'g-mix', courseId: 'course-cs-401', name: 'Mixed', leaderId: 'ST-2026-05', memberIds: ['ST-2026-05', 'ST-2026-01'] },
      // Contains only non-assigned student (04) — excluded!
      { id: 'g-excl', courseId: 'course-cs-401', name: 'Excluded', leaderId: 'ST-2026-04', memberIds: ['ST-2026-04'] },
    ]
    const mon = adminUtils.buildProfessorAssignmentMonitoring(assignment, {
      groups,
      usersById,
      submissionsByKey: {},
    })
    assert.equal(mon.groupCount, 1)
    assert.equal(mon.ungroupedCount, 1)
    assert.equal(mon.total, 2)
    assert.equal(mon.percentage, 0)

    const emptyCourseMon = adminUtils.buildProfessorAssignmentMonitoring(
      { ...assignment, assignedStudentIds: [] },
      { groups, usersById, submissionsByKey: {} },
    )
    assert.equal(emptyCourseMon.total, 0)
    assert.equal(emptyCourseMon.percentage, 0)
  })
})

describe('Critical Bug Fix Phase 2 Regressions (Priorities 1–5)', () => {
  it('shows newly enrolled students existing course assignments and hides unenrolled courses (Priority 1)', () => {
    const assignments = [
      { id: 'A1', courseId: 'course-cs-401', courseCode: 'CS-401', title: 'CS401 Lab', instructorId: 'AD-01', dueDate: '2027-01-10T23:59:00Z', assignmentTarget: ASSIGNMENT_TARGETS.ALL, assignedStudentIds: ['ST-2026-01'], driveLinks: [] },
      { id: 'A2', courseId: 'course-se-310', courseCode: 'SE-310', title: 'SE310 Lab', instructorId: 'AD-02', dueDate: '2027-01-12T23:59:00Z', assignmentTarget: ASSIGNMENT_TARGETS.ALL, assignedStudentIds: ['ST-2026-01'], driveLinks: [] },
    ]
    const courses = [
      { id: 'course-cs-401', code: 'CS-401', enrolledStudentIds: ['ST-2026-01', 'ST-2026-06'] },
      { id: 'course-se-310', code: 'SE-310', enrolledStudentIds: ['ST-2026-01'] },
    ]
    const visibleToNewStudent = assignUtils.resolveStudentAssignments(
      assignments,
      {},
      'ST-2026-06',
      usersById,
      REF_NOW,
      [],
      courses,
    )
    assert.deepEqual(visibleToNewStudent.map((a) => a.id), ['A1'])
  })

  it('keeps actual student count = 5, groups = 1, ungrouped = 3 for 5 students with 1 group of 2 (Priorities 2 & 3)', () => {
    const assignment = {
      id: 'P2-GRP',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      instructorId: 'AD-01',
      dueDate: '2027-01-20T23:59:00Z',
      submissionType: 'group',
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03', 'ST-2026-04', 'ST-2026-05'],
    }
    const groups = [
      { id: 'g-two', courseId: 'course-cs-401', name: 'Duo', leaderId: 'ST-2026-01', memberIds: ['ST-2026-01', 'ST-2026-02'] },
    ]
    const subs = {
      'P2-GRP::group::g-two': {
        submissionId: 'SUB-DUO',
        assignmentId: 'P2-GRP',
        groupId: 'g-two',
        submittedBy: 'ST-2026-01',
        submittedAt: '2026-12-23T12:00:00Z',
        isLate: false,
      },
    }
    const [resolved] = adminUtils.resolveAdminAssignments([assignment], subs, 'AD-01', usersById, REF_NOW, groups)
    assert.equal(resolved.assignedCount, 5)
    assert.equal(resolved.groupCount, 1)
    assert.equal(resolved.ungroupedCount, 3)
    assert.equal(resolved.submittedCount, 2)
    assert.equal(resolved.pendingCount, 3)
    assert.equal(resolved.submissionUnitSubmitted, 1)
    assert.equal(resolved.submissionUnitTotal, 4)
    assert.equal(resolved.completionPercentage, 25)

    // Tracking rows match counts 1:1 (2 Submitted, 3 Pending, 5 total).
    const rows = adminUtils.buildAssignmentTrackingRows(assignment, usersById, subs, REF_NOW, groups)
    assert.equal(rows.length, 5)
    assert.equal(rows.filter((r) => r.status === ASSIGNMENT_STATUS.SUBMITTED).length, 2)
    assert.equal(rows.filter((r) => r.status === ASSIGNMENT_STATUS.PENDING).length, 3)
  })

  it('counts OneDrive/SharePoint and Google Drive links together accurately (Priority 4)', () => {
    const oneDriveOnly = {
      id: 'OD-ONLY',
      oneDriveLink: 'https://1drv.ms/u/s!DemoLink',
      driveLinks: [],
    }
    const mixed = {
      id: 'MIX-LINKS',
      oneDriveLink: 'https://uni.sharepoint.com/:b:/s/course/doc',
      driveLinks: [{ label: 'Spec.pdf', url: 'https://docs.google.com/document/d/1AbCdEfGh/edit' }],
    }
    assert.equal(assignUtils.countAssignmentResources(oneDriveOnly), 1)
    assert.equal(assignUtils.formatDriveLinkCount(1, { hasOneDrive: true, hasDrive: false }), '1 OneDrive link')
    assert.equal(assignUtils.countAssignmentResources(mixed), 2)
    assert.equal(assignUtils.formatDriveLinkCount(2, { hasOneDrive: true, hasDrive: true }), '2 resource links')
  })

  it('seeds a consistent fresh-install Group assignment, leader/member group, pending OneDrive placeholder, and ack without duplicating on refresh (Priority 5)', () => {
    const assignmentsFirst = assignSvc.loadAssignmentsList()
    const groupsFirst = groupSvc.loadGroupsList()
    const subsFirst = subSvc.loadSubmissionsMap()

    const grpAssign = assignmentsFirst.find((a) => a.id === 'CS-401-GRP')
    assert.ok(grpAssign)
    assert.equal(grpAssign.submissionType, 'group')
    assert.equal(grpAssign.assignmentTarget, ASSIGNMENT_TARGETS.ALL)
    assert.equal(SEEDED_GROUP_ASSIGNMENTS[0].oneDriveLink, '')
    assert.equal(assignUtils.isValidOneDriveUrl('https://onedrive.live.com/'), false)
    assert.equal(
      grpAssign.driveLinks.some(
        (l) => l.isDemoPlaceholder && l.placeholderProvider === 'onedrive',
      ),
      true,
    )
    assert.equal(groupsFirst.length, SEEDED_GROUPS.length)
    assert.equal(groupsFirst[0].memberIds.length, 2)
    assert.ok(subsFirst[Object.keys(SEEDED_GROUP_SUBMISSIONS)[0]])

    // Refresh loads must not duplicate assignments or groups.
    const assignmentsSecond = assignSvc.loadAssignmentsList()
    const groupsSecond = groupSvc.loadGroupsList()
    assert.equal(assignmentsSecond.length, assignmentsFirst.length)
    assert.equal(groupsSecond.length, groupsFirst.length)
  })
})

describe('Critical Regression Fix Phase 3 (Targeting, Group Leadership & OneDrive Honesty)', () => {
  it('shows Selected Students assignments only to explicitly selected enrolled students (Priority 1)', () => {
    const courses = [
      {
        id: 'course-cs-401',
        code: 'CS-401',
        enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
      },
    ]
    const selectedOnly = {
      id: 'CS-401-SEL',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      title: 'Aarav Directed Reading',
      instructorId: 'AD-01',
      dueDate: '2027-01-15T23:59:00Z',
      assignmentTarget: ASSIGNMENT_TARGETS.SELECTED,
      assignedStudentIds: ['ST-2026-01'],
      driveLinks: [],
    }

    const aaravList = assignUtils.resolveStudentAssignments(
      [selectedOnly],
      {},
      'ST-2026-01',
      usersById,
      REF_NOW,
      [],
      courses,
    )
    const mayaList = assignUtils.resolveStudentAssignments(
      [selectedOnly],
      {},
      'ST-2026-02',
      usersById,
      REF_NOW,
      [],
      courses,
    )
    assert.deepEqual(aaravList.map((a) => a.id), ['CS-401-SEL'])
    assert.deepEqual(mayaList.map((a) => a.id), [])

    const [adminView] = adminUtils.resolveAdminAssignments(
      [selectedOnly],
      {},
      'AD-01',
      usersById,
      REF_NOW,
      [],
      courses,
    )
    assert.equal(adminView.assignmentTarget, ASSIGNMENT_TARGETS.SELECTED)
    assert.equal(adminView.assignedCount, 1)
  })

  it('includes newly enrolled students for All assignments but excludes them from Selected assignments (Priority 1)', () => {
    const coursesAfterEnroll = [
      {
        id: 'course-cs-401',
        code: 'CS-401',
        enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-06'],
      },
    ]
    const allAssign = {
      id: 'CS-401-ALL',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      instructorId: 'AD-01',
      dueDate: '2027-01-15T23:59:00Z',
      assignmentTarget: ASSIGNMENT_TARGETS.ALL,
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02'],
      driveLinks: [],
    }
    const selectedAssign = {
      id: 'CS-401-SEL',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      instructorId: 'AD-01',
      dueDate: '2027-01-15T23:59:00Z',
      assignmentTarget: ASSIGNMENT_TARGETS.SELECTED,
      assignedStudentIds: ['ST-2026-01'],
      driveLinks: [],
    }

    const newStudentVisible = assignUtils.resolveStudentAssignments(
      [allAssign, selectedAssign],
      {},
      'ST-2026-06',
      usersById,
      REF_NOW,
      [],
      coursesAfterEnroll,
    )
    assert.deepEqual(newStudentVisible.map((a) => a.id), ['CS-401-ALL'])

    // Removing Aarav from course excludes him from Selected assignment as well.
    const coursesAfterRemove = [
      {
        id: 'course-cs-401',
        code: 'CS-401',
        enrolledStudentIds: ['ST-2026-02', 'ST-2026-06'],
      },
    ]
    assert.deepEqual(
      assignUtils.getEffectiveAssignedStudentIds(selectedAssign, coursesAfterRemove),
      [],
    )
  })

  it('migrates legacy assignments safely without widening subsets and upgrades bare OneDrive homepage (Priorities 1 & 4)', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.COURSES,
      JSON.stringify([
        {
          id: 'course-cs-401',
          code: 'CS-401',
          title: 'Distributed Systems',
          term: 'Fall 2026',
          instructorId: 'AD-01',
          enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03', 'ST-2026-04', 'ST-2026-05'],
        },
        {
          id: 'course-cs-412',
          code: 'CS-412',
          title: 'Graph Machine Learning Seminar',
          term: 'Fall 2026',
          instructorId: 'AD-01',
          enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-05'],
        },
      ]),
    )
    window.localStorage.setItem(STORAGE_KEYS.SEED_VERSION, '2')
    window.localStorage.setItem(
      STORAGE_KEYS.ASSIGNMENTS,
      JSON.stringify([
        {
          id: 'CS-401',
          courseId: 'course-cs-401',
          courseCode: 'CS-401',
          title: 'Full Cohort',
          instructorId: 'AD-01',
          dueDate: '2027-01-10T23:59:00Z',
          assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03', 'ST-2026-04', 'ST-2026-05'],
          driveLinks: [],
        },
        {
          id: 'CS-401-CUSTOM',
          courseId: 'course-cs-401',
          courseCode: 'CS-401',
          title: 'Aarav Only Legacy',
          instructorId: 'AD-01',
          dueDate: '2027-01-12T23:59:00Z',
          assignedStudentIds: ['ST-2026-01'],
          driveLinks: [],
        },
        {
          id: 'CS-412',
          courseId: 'course-cs-412',
          courseCode: 'CS-412',
          title: 'GNN Seminar',
          instructorId: 'AD-01',
          dueDate: '2027-01-18T23:59:00Z',
          assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-05'],
          driveLinks: [],
        },
        {
          id: 'CS-401-GRP',
          courseId: 'course-cs-401',
          courseCode: 'CS-401',
          title: 'Raft Group',
          instructorId: 'AD-01',
          dueDate: '2027-01-15T23:59:00Z',
          assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03', 'ST-2026-04', 'ST-2026-05'],
          oneDriveLink: 'https://onedrive.live.com/',
          submissionType: 'group',
          driveLinks: [],
        },
      ]),
    )

    const migrated = assignSvc.loadAssignmentsList()
    const byId = Object.fromEntries(migrated.map((a) => [a.id, a]))

    assert.equal(byId['CS-401'].assignmentTarget, ASSIGNMENT_TARGETS.ALL)
    assert.equal(byId['CS-401-CUSTOM'].assignmentTarget, ASSIGNMENT_TARGETS.SELECTED)
    assert.equal(byId['CS-412'].assignmentTarget, ASSIGNMENT_TARGETS.SELECTED)
    assert.equal(byId['CS-401-GRP'].assignmentTarget, ASSIGNMENT_TARGETS.ALL)
    assert.equal(byId['CS-401-GRP'].oneDriveLink, '')
    assert.equal(
      byId['CS-401-GRP'].driveLinks.some(
        (l) => l.isDemoPlaceholder && l.placeholderProvider === 'onedrive',
      ),
      true,
    )
  })

  it('transfers leadership on leader removal, keeps group on non-leader removal, and deletes empty group (Priority 2)', () => {
    const initialGroups = [
      {
        id: 'grp-1',
        courseId: 'course-cs-401',
        name: 'Team Raft',
        leaderId: 'ST-2026-01',
        memberIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
      },
      {
        id: 'grp-other-course',
        courseId: 'course-se-310',
        name: 'Other Course Team',
        leaderId: 'ST-2026-01',
        memberIds: ['ST-2026-01', 'ST-2026-04'],
      },
    ]

    // 1. Remove non-leader (ST-2026-03) -> leader stays ST-2026-01, other course untouched.
    const afterNonLeader = groupSvc.removeStudentFromCourseGroups(
      initialGroups,
      'course-cs-401',
      'ST-2026-03',
    )
    assert.equal(afterNonLeader.changed, true)
    assert.equal(afterNonLeader.transferredLeaders.length, 0)
    assert.equal(afterNonLeader.removedGroupIds.length, 0)
    const grpAfterMember = afterNonLeader.groups.find((g) => g.id === 'grp-1')
    assert.equal(grpAfterMember.leaderId, 'ST-2026-01')
    assert.deepEqual(grpAfterMember.memberIds, ['ST-2026-01', 'ST-2026-02'])
    assert.deepEqual(
      afterNonLeader.groups.find((g) => g.id === 'grp-other-course').memberIds,
      ['ST-2026-01', 'ST-2026-04'],
    )

    // 2. Remove leader (ST-2026-01) -> leadership transfers to first remaining member (ST-2026-02).
    const afterLeader = groupSvc.removeStudentFromCourseGroups(
      afterNonLeader.groups,
      'course-cs-401',
      'ST-2026-01',
    )
    assert.equal(afterLeader.transferredLeaders.length, 1)
    assert.equal(afterLeader.transferredLeaders[0].newLeaderId, 'ST-2026-02')
    const grpAfterLeader = afterLeader.groups.find((g) => g.id === 'grp-1')
    assert.equal(grpAfterLeader.leaderId, 'ST-2026-02')
    assert.deepEqual(grpAfterLeader.memberIds, ['ST-2026-02'])

    // Removed former leader cannot acknowledge future group assignment; new leader CAN.
    const futureGroupAssignment = {
      id: 'CS-401-GRP-2',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      dueDate: '2027-01-25T23:59:00Z',
      submissionType: 'group',
    }
    const blocked = assignUtils.acknowledgeGroupSubmissionRecord({
      assignment: futureGroupAssignment,
      group: grpAfterLeader,
      studentId: 'ST-2026-01',
      submissionsByKey: {},
    })
    assert.equal(blocked.ok, false)

    const allowed = assignUtils.acknowledgeGroupSubmissionRecord({
      assignment: futureGroupAssignment,
      group: grpAfterLeader,
      studentId: 'ST-2026-02',
      submissionsByKey: {},
      nowMs: new Date('2027-01-20T12:00:00Z').getTime(),
    })
    assert.equal(allowed.ok, true)
    assert.equal(allowed.submission.submittedBy, 'ST-2026-02')

    // 3. Remove last remaining member (ST-2026-02) -> empty group removed, submission record preserved.
    const afterLast = groupSvc.removeStudentFromCourseGroups(
      afterLeader.groups,
      'course-cs-401',
      'ST-2026-02',
    )
    assert.deepEqual(afterLast.removedGroupIds, ['grp-1'])
    assert.equal(afterLast.groups.some((g) => g.id === 'grp-1'), false)
    assert.equal(afterLast.groups.some((g) => g.id === 'grp-other-course'), true)
    assert.ok(allowed.submissionsByKey[allowed.key])
  })
})

describe('Group Management UI, Navigation & Professor Overview', () => {
  it('registers Groups routes and navigation entries for both Student and Professor portals', () => {
    assert.equal(constants.ROUTES.STUDENT_GROUPS, '/student/groups')
    assert.equal(constants.ROUTES.ADMIN_GROUPS, '/admin/groups')
    assert.equal(
      constants.STUDENT_NAV_ITEMS.some(
        (item) => item.label === 'Groups' && item.path === '/student/groups',
      ),
      true,
    )
    assert.equal(
      constants.ADMIN_NAV_ITEMS.some(
        (item) => item.label === 'Groups' && item.path === '/admin/groups',
      ),
      true,
    )

    const appSource = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8')
    assert.ok(appSource.includes('StudentGroupsPage'))
    assert.ok(appSource.includes('AdminGroupsPage'))
    assert.ok(appSource.includes('ROUTES.STUDENT_GROUPS'))
    assert.ok(appSource.includes('ROUTES.ADMIN_GROUPS'))

    const studentIdx = fs.readFileSync(path.join(ROOT, 'src/pages/student/index.js'), 'utf8')
    const adminIdx = fs.readFileSync(path.join(ROOT, 'src/pages/admin/index.js'), 'utf8')
    assert.ok(studentIdx.includes('StudentGroupsPage'))
    assert.ok(adminIdx.includes('AdminGroupsPage'))
  })

  it('wires StudentGroupsPage and AdminGroupsPage to existing GroupContext with required copy and read-only Professor view', () => {
    const studentPage = fs.readFileSync(
      path.join(ROOT, 'src/pages/student/StudentGroupsPage.jsx'),
      'utf8',
    )
    assert.ok(studentPage.includes('useGroups()'))
    assert.ok(
      studentPage.includes(
        'You are not part of any group. Create or join one to submit this assignment.',
      ),
    )
    assert.ok(studentPage.includes('CreateGroupModal'))
    assert.ok(studentPage.includes('Join Group'))
    assert.ok(studentPage.includes('Acknowledged by'))

    const adminPage = fs.readFileSync(
      path.join(ROOT, 'src/pages/admin/AdminGroupsPage.jsx'),
      'utf8',
    )
    assert.ok(adminPage.includes('useGroups()'))
    assert.ok(adminPage.includes('buildCourseGroupsOverview'))
    assert.ok(adminPage.includes('Acknowledged by'))
    assert.ok(adminPage.includes('getAdminMonitoringRoute'))
    // Professor Groups view must stay read-only (no create/join/delete group controls).
    assert.equal(adminPage.includes('CreateGroupModal'), false)
    assert.equal(adminPage.includes('createGroup('), false)
    assert.equal(adminPage.includes('deleteGroup'), false)
  })

  it('enforces duplicate group names, single membership per course, and course isolation', () => {
    const cs401 = {
      id: 'course-cs-401',
      code: 'CS-401',
      enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03', 'ST-2026-04'],
    }
    const se310 = {
      id: 'course-se-310',
      code: 'SE-310',
      enrolledStudentIds: ['ST-2026-01', 'ST-2026-03'],
    }
    const existing = [
      {
        id: 'grp-cs401-1',
        courseId: 'course-cs-401',
        name: 'Team Raft Pioneers',
        leaderId: 'ST-2026-01',
        memberIds: ['ST-2026-01', 'ST-2026-02'],
      },
    ]

    // Duplicate group name in same course blocked (case-insensitive).
    const dupName = groupSvc.createGroupRecord({
      groups: existing,
      course: cs401,
      studentId: 'ST-2026-03',
      name: 'team raft pioneers',
    })
    assert.equal(dupName.ok, false)

    // Same name in a DIFFERENT course succeeds (course isolation).
    const otherCourse = groupSvc.createGroupRecord({
      groups: existing,
      course: se310,
      studentId: 'ST-2026-03',
      name: 'Team Raft Pioneers',
    })
    assert.equal(otherCourse.ok, true)
    assert.equal(otherCourse.group.leaderId, 'ST-2026-03')

    // Valid new group in CS-401 + valid join + blocking duplicate/second membership.
    const created = groupSvc.createGroupRecord({
      groups: otherCourse.groups,
      course: cs401,
      studentId: 'ST-2026-03',
      name: 'Consensus Builders',
    })
    assert.equal(created.ok, true)

    const joined = groupSvc.joinGroupRecord({
      groups: created.groups,
      course: cs401,
      groupId: created.group.id,
      studentId: 'ST-2026-04',
    })
    assert.equal(joined.ok, true)
    assert.deepEqual(joined.group.memberIds, ['ST-2026-03', 'ST-2026-04'])

    const secondGroupJoin = groupSvc.joinGroupRecord({
      groups: joined.groups,
      course: cs401,
      groupId: 'grp-cs401-1',
      studentId: 'ST-2026-04',
    })
    assert.equal(secondGroupJoin.ok, false)
  })

  it('builds Professor course groups overview preserving Team Raft Pioneers, shared ack, and ungrouped students', () => {
    const cs401Course = {
      id: 'course-cs-401',
      code: 'CS-401',
      title: 'Distributed Systems',
      enrolledStudentIds: [
        'ST-2026-01',
        'ST-2026-02',
        'ST-2026-03',
        'ST-2026-04',
        'ST-2026-05',
      ],
    }
    const overview = adminUtils.buildCourseGroupsOverview({
      course: cs401Course,
      groups: SEEDED_GROUPS,
      assignments: [...SEEDED_ASSIGNMENTS, ...SEEDED_GROUP_ASSIGNMENTS],
      submissionsByKey: SEEDED_GROUP_SUBMISSIONS,
      usersById,
      nowMs: REF_NOW,
    })

    assert.equal(overview.totalGroups, 1)
    assert.equal(overview.groupAssignments.length, 1)
    assert.equal(overview.ungroupedStudents.length, 3)

    const raft = overview.courseGroups[0]
    assert.equal(raft.name, 'Team Raft Pioneers')
    assert.equal(raft.leaderName, 'Aarav Sharma')
    assert.deepEqual(
      raft.members.map((m) => m.name),
      ['Aarav Sharma', 'Maya Patel'],
    )
    assert.equal(raft.assignmentStatuses[0].status, ASSIGNMENT_STATUS.SUBMITTED)
    assert.equal(raft.assignmentStatuses[0].acknowledgedByName, 'Aarav Sharma')
  })
})

describe('Complete Notification Workflow', () => {
  it('creates notifications for assignment creation targeting All vs Selected students', () => {
    const courses = [
      {
        id: 'course-cs-401',
        code: 'CS-401',
        enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
      },
    ]
    const allAssignment = {
      id: 'N-ALL',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      title: 'Raft Consensus Lab',
      instructorId: 'AD-01',
      dueDate: '2027-01-15T23:59:00Z',
      assignmentTarget: ASSIGNMENT_TARGETS.ALL,
      assignedStudentIds: ['ST-2026-01'],
      submissionType: 'individual',
    }
    const selectedAssignment = {
      ...allAssignment,
      id: 'N-SEL',
      title: 'Aarav Directed Reading',
      assignmentTarget: ASSIGNMENT_TARGETS.SELECTED,
      assignedStudentIds: ['ST-2026-01'],
    }
    const sender = usersById['AD-01']

    const allCreated = notifUtils.buildAssignmentCreatedNotifications({
      assignment: allAssignment,
      sender,
      courses,
    })
    assert.deepEqual(
      allCreated.map((n) => n.recipientId),
      ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
    )
    assert.equal(allCreated[0].assignmentTitle, 'Raft Consensus Lab')
    assert.equal(allCreated[0].courseCode, 'CS-401')
    assert.equal(allCreated[0].senderName, 'Dr. Ananya Rao')

    const selCreated = notifUtils.buildAssignmentCreatedNotifications({
      assignment: selectedAssignment,
      sender,
      courses,
    })
    assert.deepEqual(selCreated.map((n) => n.recipientId), ['ST-2026-01'])
  })

  it('notifies only on meaningful assignment edits and deduplicates repeated calls', () => {
    const courses = [
      {
        id: 'course-cs-401',
        code: 'CS-401',
        enrolledStudentIds: ['ST-2026-01', 'ST-2026-02'],
      },
    ]
    const prev = {
      id: 'N-UPD',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      title: 'Lab 2',
      description: 'Original',
      dueDate: '2027-01-10T23:59:00Z',
      assignmentTarget: ASSIGNMENT_TARGETS.ALL,
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02'],
      submissionType: 'individual',
      oneDriveLink: '',
      driveLinks: [],
    }
    const unchanged = notifUtils.buildAssignmentUpdatedNotifications({
      previousAssignment: prev,
      updatedAssignment: { ...prev },
      sender: usersById['AD-01'],
      courses,
    })
    assert.equal(unchanged.length, 0)

    const updated = { ...prev, dueDate: '2027-01-14T23:59:00Z' }
    const firstBatch = notifUtils.buildAssignmentUpdatedNotifications({
      previousAssignment: prev,
      updatedAssignment: updated,
      sender: usersById['AD-01'],
      courses,
    })
    assert.equal(firstBatch.length, 2)
    assert.equal(firstBatch[0].title, 'Deadline Updated')

    const uniqueFirst = notifUtils.filterDuplicateNotifications(firstBatch, [])
    assert.equal(uniqueFirst.length, 2)
    const uniqueSecond = notifUtils.filterDuplicateNotifications(firstBatch, uniqueFirst)
    assert.equal(uniqueSecond.length, 0)
  })

  it('targets Unsubmitted, All, and Selected reminders while excluding acknowledged group members', () => {
    const courses = [
      {
        id: 'course-cs-401',
        code: 'CS-401',
        enrolledStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
      },
    ]
    const groupAssignment = {
      id: 'CS-401-GRP',
      courseId: 'course-cs-401',
      courseCode: 'CS-401',
      title: 'Raft Cluster Walkthrough',
      instructorId: 'AD-01',
      dueDate: '2027-01-20T23:59:00Z',
      assignmentTarget: ASSIGNMENT_TARGETS.ALL,
      assignedStudentIds: ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
      submissionType: 'group',
    }
    const groups = [
      {
        id: 'grp-1',
        courseId: 'course-cs-401',
        name: 'Team Raft Pioneers',
        leaderId: 'ST-2026-01',
        memberIds: ['ST-2026-01', 'ST-2026-02'],
      },
    ]
    const subs = {
      'CS-401-GRP::group::grp-1': {
        submissionId: 'SUB-1',
        assignmentId: 'CS-401-GRP',
        groupId: 'grp-1',
        submittedBy: 'ST-2026-01',
        submittedAt: '2026-12-22T12:00:00Z',
        isLate: false,
      },
    }

    // Unsubmitted excludes both Aarav and Maya (their group already acknowledged).
    const pendingNotifs = notifUtils.buildAssignmentReminderNotifications({
      assignment: groupAssignment,
      sender: usersById['AD-01'],
      scope: 'pending',
      courses,
      groups,
      submissionsByKey: subs,
      nowMs: REF_NOW,
    })
    assert.deepEqual(pendingNotifs.map((n) => n.recipientId), ['ST-2026-03'])

    // All includes every effectively assigned student.
    const allNotifs = notifUtils.buildAssignmentReminderNotifications({
      assignment: groupAssignment,
      sender: usersById['AD-01'],
      scope: 'all',
      courses,
      groups,
      submissionsByKey: subs,
      nowMs: REF_NOW,
    })
    assert.deepEqual(
      allNotifs.map((n) => n.recipientId),
      ['ST-2026-01', 'ST-2026-02', 'ST-2026-03'],
    )

    // Selected intersects strictly with effective audience (ST-2026-99 excluded).
    const selectedNotifs = notifUtils.buildAssignmentReminderNotifications({
      assignment: groupAssignment,
      sender: usersById['AD-01'],
      scope: 'selected',
      targetStudentIds: ['ST-2026-02', 'ST-2026-99'],
      courses,
      groups,
      submissionsByKey: subs,
      customMessage: 'Custom reminder note',
      nowMs: REF_NOW,
    })
    assert.deepEqual(selectedNotifs.map((n) => n.recipientId), ['ST-2026-02'])
    assert.equal(selectedNotifs[0].message, 'Custom reminder note')
  })

  it('tracks unread counts per recipient and verifies StudentNotificationBell navigation wiring', () => {
    const sample = [
      { id: '1', recipientId: 'ST-2026-01', message: 'A', read: false },
      { id: '2', recipientId: 'ST-2026-01', message: 'B', read: true },
      { id: '3', recipientId: 'ST-2026-02', message: 'C', read: false },
    ]
    assert.equal(notifUtils.countUnreadNotifications(sample, 'ST-2026-01'), 1)
    assert.equal(notifUtils.countUnreadNotifications(sample, 'ST-2026-02'), 1)
    assert.equal(notifUtils.countUnreadNotifications(sample, 'ST-2026-03'), 0)

    const bellSource = fs.readFileSync(
      path.join(ROOT, 'src/components/student/StudentNotificationBell.jsx'),
      'utf8',
    )
    assert.ok(bellSource.includes('getStudentDetailRoute'))
    assert.ok(bellSource.includes('markAsRead'))
    assert.ok(bellSource.includes('markAllAsRead'))
    assert.ok(bellSource.includes('No notifications yet'))
  })

  it('renders group-specific metadata in SubmissionReceiptModal and statusNote on mobile monitoring cards', () => {
    const receiptSource = fs.readFileSync(
      path.join(ROOT, 'src/components/student/SubmissionReceiptModal.jsx'),
      'utf8',
    )
    assert.ok(receiptSource.includes('submission.groupId'))
    assert.ok(receiptSource.includes('Acknowledged By'))

    const monitorSource = fs.readFileSync(
      path.join(ROOT, 'src/pages/admin/AdminAssignmentMonitoringPage.jsx'),
      'utf8',
    )
    assert.equal(monitorSource.split('row.statusNote').length - 1 >= 2, true)
  })

  it('computes sendNotifications synchronously outside React state updaters to avoid returning [] in React 19', () => {
    const ctxSource = fs.readFileSync(
      path.join(ROOT, 'src/context/NotificationContext.jsx'),
      'utf8',
    )
    assert.ok(ctxSource.includes('notificationsRef.current'))
    assert.equal(
      ctxSource.includes('created = filterDuplicateNotifications(candidateEntries, prev)'),
      false,
    )
    assert.ok(
      ctxSource.includes('const created = filterDuplicateNotifications(candidateEntries, current)'),
    )
  })
})
