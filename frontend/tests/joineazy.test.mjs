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
const { ROLES, STORAGE_KEYS, THEMES, ASSIGNMENT_STATUS, SORT_OPTIONS } = constants

const usersLoaded = await loadModuleWithAliases('src/data/users.js', {
  '@/utils/constants': constantsUrl,
})
const { SEEDED_USERS, ADMIN_USERS, STUDENT_USERS } = usersLoaded.mod
const usersById = Object.fromEntries(SEEDED_USERS.map((u) => [u.id, u]))

const assignDataLoaded = await loadModuleWithAliases('src/data/assignments.js')
const { SEEDED_ASSIGNMENTS } = assignDataLoaded.mod

const authSvcLoaded = await loadModuleWithAliases('src/services/authService.js', {
  '@/data/users': usersLoaded.url,
  '@/utils/constants': constantsUrl,
})
const authSvc = authSvcLoaded.mod

const assignUtilsLoaded = await loadModuleWithAliases('src/utils/assignmentUtils.js', {
  '@/utils/constants': constantsUrl,
})
const assignUtils = assignUtilsLoaded.mod

const adminUtilsLoaded = await loadModuleWithAliases('src/utils/adminUtils.js', {
  '@/utils/constants': constantsUrl,
  '@/utils/assignmentUtils': assignUtilsLoaded.url,
})
const adminUtils = adminUtilsLoaded.mod

const assignSvcLoaded = await loadModuleWithAliases('src/services/assignmentService.js', {
  '@/data/assignments': assignDataLoaded.url,
  '@/utils/constants': constantsUrl,
})
const assignSvc = assignSvcLoaded.mod

const subSvcLoaded = await loadModuleWithAliases('src/services/submissionService.js', {
  '@/data/assignments': assignDataLoaded.url,
  '@/utils/constants': constantsUrl,
})
const subSvc = subSvcLoaded.mod

const notifSvcLoaded = await loadModuleWithAliases('src/services/notificationService.js', {
  '@/utils/constants': constantsUrl,
})
const notifSvc = notifSvcLoaded.mod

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
      password: 'pw',
      role: ROLES.ADMIN,
    })
    assert.equal(wrongPortal.ok, false)
    assert.equal(wrongPortal.field, 'form')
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
    assert.equal(seeds.length, 5)
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION), '1')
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
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION), '1')
  })

  it('recovers from corrupted assignments JSON by persisting fresh relative seeds', () => {
    window.localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, '{not-valid-json')
    const recovered = assignSvc.loadAssignmentsList()
    assert.equal(recovered.length, 5)
    assert.equal(window.localStorage.getItem(STORAGE_KEYS.SEED_VERSION), '1')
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
