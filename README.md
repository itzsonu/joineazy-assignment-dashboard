# Joineazy — Student, Group & Assignment Management (Round 2)

A responsive academic SaaS web application connecting **Professors** and **Students**, built with **React 19**, **Vite 6**, **React Router 7**, and **Tailwind CSS v4**. Runs completely client-side with a simulated JWT-style session and persistent browser storage (`localStorage` / `sessionStorage`) — no backend required.

Built on the Round 1 prototype for the **Joineazy Frontend Intern Assignment — Round 2**.

---

## Links

- **GitHub Repository:** https://github.com/itzsonu/joineazy-assignment-dashboard
- **Deployed Application:** https://joineazy-assignment-dashboard-six.vercel.app/login *(redeploy with Vercel Root Directory set to `frontend`)*
- **Demo Video (3–5 min):** _Pending recording (must include both roles and a group submission)_
- **Submission PDF:** `FullName-Round2.pdf` _(to be finalized with GitHub, deployed URL, and demo video link)_

---

## Overview & Problem Solved

Professors need a structured place to organize courses, publish Individual or Group coursework with exact deadlines and OneDrive/Google Drive links, and monitor who has submitted vs. who is still pending. Students need a clear dashboard showing their enrolled courses, deadlines, resources, self-service group formation, and reliable submission acknowledgements.

### Main Features

- **Authentication & Registration (Both Roles):** Login and Register forms with field-level validation, password visibility toggle, Student/Professor role picker (`professor` maps internally to `admin`), searchable demo account selector (`AccountSearchSelect`), simulated University SSO modal, `Remember me` (`localStorage` vs. `sessionStorage`), and a simulated JWT-style 3-part session token (`sub`, `role`, `jti`, `iat`, `exp` — never stores passwords).
- **Professor Portal (`/admin/*`):**
  - Dashboard with clickable **My Courses** cards, **Create Course** modal, KPIs, horizontal completion bars, dark/light-aware donut chart, and overdue follow-up reminders.
  - Course-specific Assignments page (`/admin/courses/:courseId/assignments`) to create, edit, and inspect assignments with **title, description, deadline date & time, OneDrive link** (`onedrive.live.com`, `1drv.ms`, `*.sharepoint.com`), and **Individual / Group** submission type (preserving legacy Google Drive links).
  - Live **Submission Monitoring** (`Monitor Progress`) modal showing `Submitted / Total`, `Pending` count, percentage progress bar, and `All` / `Submitted` / `Pending` drill-down lists with `On-time` / `Late` timing badges for both **Individual** students and **Group** rosters (leader + members).
  - Strict creator-based isolation (`AD-01` cannot view or edit `AD-02`'s courses/assignments).
- **Student Portal (`/student/*`):**
  - Dashboard with clickable **My Courses** cards (strictly filtered by `enrolledStudentIds`; clean empty state for unenrolled students), progress ring, KPIs, overdue banner, and persistent notification bell.
  - Course-specific Assignments page (`/student/courses/:courseId/assignments`) displaying title, description, deadline date & time, OneDrive & Google Drive links, submission type, and acknowledgement status.
  - **Individual acknowledgement:** `"Yes, I have submitted"` → confirmation modal → timestamped locked record (`assignmentId::studentId`), plus isolated `@media print` receipt.
  - **Groups (simple, course-scoped):** Create a group (creator becomes **Leader**) or join an existing group in the same course; view **My Group** with leader badge and members. One group per student per course; no artificial group-size caps.
  - **Group acknowledgement:** Students without a group see `"You are not part of any group. Create or join one to submit this assignment."` with Create/Join buttons. Only the **group leader** can acknowledge; every member sees **`Acknowledged by [Leader Name] on [date and time]`**.
- **UI/UX, Accessibility & Themes:** Light (*Editorial Academic Clarity*) and Dark (`joineazy_theme_v1`) themes with pre-paint bootstrap, skip links, focus trapping, Escape dismissal, WCAG AA `text-ash` contrast, `prefers-reduced-motion` animations, top-level `ErrorBoundary` with scoped `Reset Demo Data`, and formula-safe CSV export.

---

## Tech Stack

- **UI & Routing:** `react@^19.1.0` (`19.3.1`), `react-dom@^19.1.0` (`19.3.1`), `react-router-dom@^7.6.0` (`7.18.8`)
- **Styling & Icons:** `tailwindcss@^4.1.7` (`4.3.5`), `@tailwindcss/vite@^4.1.7`, `lucide-react@^0.511.0`
- **Build & Lint:** `vite@^6.3.5` (`6.4.6`), `@vitejs/plugin-react@^4.4.1`, `eslint@^9.25.0` (`9.39.5`)
- **Testing:** Node.js built-in `node:test` + `node:assert/strict` (zero extra dependencies)
- **Persistence:** Browser `localStorage` & `sessionStorage` with cross-tab `storage` event sync

---

## Component Structure Diagram

```mermaid
flowchart TD
  EB["ErrorBoundary (main.jsx)"] --> BR["BrowserRouter (App.jsx)"]
  BR --> P["Providers: Theme → Auth → Assignment → Course → Group → Notification → Toast"]
  P --> PUB["PublicOnlyRoute: /login, /register"]
  P --> STU["ProtectedRoute ('student') → StudentLayout"]
  P --> ADM["ProtectedRoute ('admin' / Professor) → AdminLayout"]
  STU --> SP["Overview (Courses) · CourseAssignments (Groups & Ack) · Assignments · Detail · Archive"]
  ADM --> AP["Dashboard (Courses) · CourseAssignments (CRUD & Monitoring) · Assignments · Monitoring · Students"]
  P --> SVC["Services: authService · assignmentService · courseService · groupService · submissionService · notificationService"]
```

---

## Setup & Scripts

The React application lives inside **`frontend/`**.

```bash
git clone https://github.com/itzsonu/joineazy-assignment-dashboard.git
cd frontend
npm install
npm run dev
```

| Command (inside `frontend/`) | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite dev server at `http://localhost:5173/` |
| `npm run build` | Production bundle output to `frontend/dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across `.js` and `.jsx` files |
| `npm test` | Run **40 automated tests** (11 suites) via `node --test` |

### Vercel Deployment Configuration

- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Rewrite:** configured in `frontend/vercel.json` (`/(.*) → /index.html`)

---

## Demo Login Details

Seeded demo accounts verify against the demo password **`joineazy-demo`** (stored only as a non-plaintext digest — wrong passwords are rejected). You can also register new Student/Professor accounts on `/register`, which verify their chosen password.

### Professor Accounts (Internal Role: `admin`)

| ID | Name | Email | Seeded Courses Owned |
| :--- | :--- | :--- | :--- |
| `AD-01` | Dr. Ananya Rao | `ananya.rao@joineazy.edu` | `CS-401`, `CS-405`, `CS-412` |
| `AD-02` | Prof. David Miller | `david.miller@joineazy.edu` | `SE-310`, `SE-302` |

### Student Accounts (Internal Role: `student`)

| ID | Name | Email | Enrolled Courses |
| :--- | :--- | :--- | :--- |
| `ST-2026-01` | Aarav Sharma | `aarav.sharma@joineazy.edu` | `SE-310`, `CS-405`, `CS-401`, `SE-302`, `CS-412` |
| `ST-2026-02` | Maya Patel | `maya.patel@joineazy.edu` | `SE-310`, `CS-405`, `CS-401`, `SE-302`, `CS-412` |
| `ST-2026-03` | Liam O'Connor | `liam.oconnor@joineazy.edu` | `SE-310`, `CS-405`, `CS-401`, `SE-302` |
| `ST-2026-04` | Sofia Martinez | `sofia.martinez@joineazy.edu` | `SE-310`, `CS-405`, `CS-401`, `SE-302` |
| `ST-2026-05` | Noah Kim | `noah.kim@joineazy.edu` | `SE-310`, `CS-405`, `CS-401`, `SE-302`, `CS-412` |

---

## Design Choices

- **Role Mapping Without Breaking Round 1:** Internal role values remain `student` and `admin`; `ROLE_LABELS` displays `admin` as **Professor** and `normalizeRole('professor') → 'admin'`, preserving all routes, seeded accounts, and sessions.
- **Course Normalization & Additive Migration:** `courseService.migrateCoursesFromAssignments()` creates one `Course` per unique existing `courseCode` (`joineazy_courses_v1`) and backfills `courseId` on assignments while retaining `courseCode` and existing submissions intact.
- **Shared Group Submission Keys:** All submissions share `joineazy_submissions_v1` — individual records use `{assignmentId}::{studentId}`, and group records use `{assignmentId}::group::{groupId}`, ensuring a single authoritative acknowledgement and timestamp visible to every member.
- **Exact Deadline Parity:** Both status badges (`Pending` / `Overdue`) and submission `isLate` flags compare exact timestamps via `isDeadlinePast()`. Calendar-day math (`getCalendarDayDiff()`) is kept strictly for human-readable labels.
- **OneDrive + Google Drive Support:** `getResourceProvider()` validates HTTPS links for `onedrive.live.com`, `1drv.ms`, `*.sharepoint.com`, `drive.google.com`, and `docs.google.com`, rendering the matching brand icon and safe `target="_blank" rel="noopener noreferrer"` links.
- **Reusable Primitives:** Shared `CourseCard`, `SubmissionTypeBadge`, `StatusBadge`, `DriveLinkCard`, `ModalShell`, `ProgressRing`, and `AccountSearchSelect` maintain visual consistency across both portals in Light and Dark themes.
- **Mock Backend Trade-Off:** Versioned `localStorage` keys (`joineazy_*_v1`) enable zero-setup demos and cross-tab sync, while passwords are never written to session tokens. *(Client-side auth is for demonstration only and not production security.)*

### Browser Storage Keys

| Key | Purpose |
| :--- | :--- |
| `joineazy_users_v1` | Registered Student/Professor accounts (merged with `SEEDED_USERS`) |
| `joineazy_auth_session_v1` | Active simulated JWT-style token session (`localStorage` or `sessionStorage`) |
| `joineazy_courses_v1` | Course entities, instructors, and enrolled student IDs |
| `joineazy_groups_v1` | Course-scoped student groups, leaders, and members |
| `joineazy_assignments_v1` | Assignments (with `courseId`, `oneDriveLink`, `submissionType`, legacy `driveLinks`) |
| `joineazy_submissions_v1` | Full snapshot `{ __full: true, records }` of individual & group acknowledgements |
| `joineazy_notifications_v1` | Recipient-scoped Professor-to-Student reminders |
| `joineazy_theme_v1` | Selected theme (`light` / `dark`) |
| `joineazy_seed_version_v1` | Seed migration version marker |

---

## Screenshots / GIFs

_Screenshots pending manual capture from the live browser (Student dashboard, Professor dashboard, course assignments, group workflow, and submission monitoring)._

---

## Folder Structure

```text
joineazy/
├── .gitignore
├── README.md
└── frontend/
    ├── public/favicon.svg
    ├── src/
    │   ├── assets/ (GoogleDriveIcon, OneDriveIcon, EmptyTrayIllustration)
    │   ├── components/
    │   │   ├── admin/ (AdminEmptyState, AssignmentFormDrawer, CourseAssignmentModal, CourseFormModal, DeleteAssignmentModal, SubmissionMonitoringModal)
    │   │   ├── common/ (AccountSearchSelect, Avatar, CourseCard, DriveLinkChip, ErrorBoundary, Logo, ModalShell, ProgressRing, ProtectedRoute, PublicOnlyRoute, StatusBadge, SubmissionTypeBadge, ThemeToggle)
    │   │   └── student/ (AssignmentRowCard, CreateGroupModal, StudentEmptyState, StudentNotificationBell, SubmissionFlowModal, SubmissionReceiptModal)
    │   ├── context/ (Auth, Assignment, Course, Group, Notification, Theme, Toast)
    │   ├── data/ (assignments.js, users.js)
    │   ├── hooks/ (useAuth, useAssignments, useCourses, useGroups, useNotifications, useTheme, useToast, useEscapeKey, useFocusTrap)
    │   ├── layouts/ (AdminLayout, StudentLayout)
    │   ├── pages/
    │   │   ├── auth/ (LoginPage, RegisterPage)
    │   │   ├── student/ (StudentOverviewPage, StudentCourseAssignmentsPage, StudentAssignmentsPage, StudentAssignmentDetailPage, StudentArchivePage)
    │   │   └── admin/ (AdminDashboardPage, AdminCourseAssignmentsPage, AdminAssignmentsPage, AdminAssignmentMonitoringPage, AdminStudentsPage)
    │   ├── services/ (authService, assignmentService, courseService, groupService, submissionService, notificationService)
    │   ├── utils/ (adminUtils, assignmentUtils, constants, demoReset)
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── tests/joineazy.test.mjs
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    ├── vercel.json
    └── vite.config.js
```
