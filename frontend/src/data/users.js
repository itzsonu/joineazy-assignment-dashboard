import { ROLES } from '@/utils/constants'

/**
 * Canonical Seeded Users — Joineazy v2.0 Specification
 * 2 Admin (Professor) accounts + 5 Student accounts.
 * Avatar colors strictly follow v2.0 §1.2 (initials-only circles, no photos).
 */
const DEMO_PASSWORD_HASH = 'dj1_6ce64f37'

export const SEEDED_USERS = Object.freeze([
  // Admin (Professor) Users
  {
    id: 'AD-01',
    name: 'Dr. Ananya Rao',
    email: 'ananya.rao@joineazy.edu',
    role: ROLES.ADMIN,
    initials: 'AR',
    subtitle: 'Associate Professor, Computer Science',
    avatarBg: '#235346',
    avatarText: '#FAF9F6',
    passwordHash: DEMO_PASSWORD_HASH,
  },
  {
    id: 'AD-02',
    name: 'Prof. David Miller',
    email: 'david.miller@joineazy.edu',
    role: ROLES.ADMIN,
    initials: 'DM',
    subtitle: 'Senior Lecturer, Software Engineering',
    avatarBg: '#235346',
    avatarText: '#FAF9F6',
    passwordHash: DEMO_PASSWORD_HASH,
  },

  // Student Users
  {
    id: 'ST-2026-01',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@joineazy.edu',
    role: ROLES.STUDENT,
    initials: 'AS',
    subtitle: 'CS Senior Cohort · Fall 2026',
    avatarBg: '#EDF4F1',
    avatarText: '#1E4D40',
    passwordHash: DEMO_PASSWORD_HASH,
  },
  {
    id: 'ST-2026-02',
    name: 'Maya Patel',
    email: 'maya.patel@joineazy.edu',
    role: ROLES.STUDENT,
    initials: 'MP',
    subtitle: 'CS Senior Cohort · Fall 2026',
    avatarBg: '#F5EFE6',
    avatarText: '#7C4A21',
    passwordHash: DEMO_PASSWORD_HASH,
  },
  {
    id: 'ST-2026-03',
    name: "Liam O'Connor",
    email: 'liam.oconnor@joineazy.edu',
    role: ROLES.STUDENT,
    initials: 'LO',
    subtitle: 'CS Senior Cohort · Fall 2026',
    avatarBg: '#EEF2F6',
    avatarText: '#334155',
    passwordHash: DEMO_PASSWORD_HASH,
  },
  {
    id: 'ST-2026-04',
    name: 'Sofia Martinez',
    email: 'sofia.martinez@joineazy.edu',
    role: ROLES.STUDENT,
    initials: 'SM',
    subtitle: 'CS Senior Cohort · Fall 2026',
    avatarBg: '#FBEFE9',
    avatarText: '#9A4223',
    passwordHash: DEMO_PASSWORD_HASH,
  },
  {
    id: 'ST-2026-05',
    name: 'Noah Kim',
    email: 'noah.kim@joineazy.edu',
    role: ROLES.STUDENT,
    initials: 'NK',
    subtitle: 'CS Senior Cohort · Fall 2026',
    avatarBg: '#EEF3EE',
    avatarText: '#2C4F3B',
    passwordHash: DEMO_PASSWORD_HASH,
  },
])

export const ADMIN_USERS = SEEDED_USERS.filter((user) => user.role === ROLES.ADMIN)
export const STUDENT_USERS = SEEDED_USERS.filter((user) => user.role === ROLES.STUDENT)
