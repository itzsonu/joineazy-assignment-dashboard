# Joineazy — Assignment & Review Dashboard (Task 1)

A modern, responsive educational SaaS web application connecting **Professors (Admins)** and **Students**, built with **React 19**, **Vite 6**, **React Router 7**, and **Tailwind CSS v4** — with no backend required. All state persists cleanly in browser storage (`localStorage` and `sessionStorage`).

Built for the **Joineazy Frontend Intern Assignment — Task 1**.

---

## Links

- **GitHub Repository:** https://github.com/itzsonu/joineazy-assignment-dashboard
- **Deployed Application:** _Pending deployment_
- **Demo Video (3–5 min):** _Pending recording_
- **Submission PDF:** `FullName-Task1.pdf` _(to be exported after deployment & video links are finalized)_

---

## Features

### Authentication, Searchable Account Selection & Simulated SSO
- Split editorial dual-role login (**Student Portal** and **Faculty Admin** tabs) preserving the canonical *Editorial Academic Clarity* aesthetic.
- **Searchable Account Selector (`AccountSearchSelect`):** Reusable ARIA combobox replacing large stacked account lists. Dynamically filters seeded users case-insensitively by **name**, **email**, or **ID**, supports full keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`), displays initials/name/email/ID cleanly, shows a `"No matching accounts found"` state, and works identically for both Student (`pine`) and Faculty Admin (`terracotta`) tabs.
- **Simulated University SSO:** Clicking **"Continue with University SSO (Demo)"** (available on both Student and Faculty Admin tabs) opens an accessible confirmation modal explaining that SSO is simulated and routes through the existing mock authentication service, validation, `Remember Me`, and role-based redirects for the currently selected account (no OAuth bypass).
- **Remember Me** persistence:
  - **Checked:** saves session to `localStorage` (survives browser restart).
  - **Unchecked:** saves session to `sessionStorage` (current tab only).
- Protected React Router routes redirect unauthenticated users to `/login` and redirect cross-role access attempts back to the user's permitted home route.

### Student Portal (`Overview · Assignments · Archive`)
- **Overview:** Dynamic greeting, overall completion progress ring & segmented bar, `Submitted` / `Pending` / `Overdue` KPI tiles, overdue alert banner (when applicable), prioritized `Up Next` queue, and `Recently Completed` feed.
- **Assignments:** Live search (title, course code, description, professor), count-badged status filter pills (zero-count pills stay visible), strict chronological sorting (`Due Date: Soonest`, `Due Date: Latest`, `Course Code: A–Z`), and dual-mode empty states (`No assignments yet` & `No matching assignments` with `Clear Filters`).
- **Assignment Details:** Full brief, rubric checklist, Google Drive reference section (genuine HTTPS Google Drive/Docs links open safely in a new tab; unlinked seeded items render honestly as non-clickable **Demo** placeholders), and distinct `Pending`, `Overdue`, and locked `Submitted` states.
- **Two-Step Submission Confirmation:**
  1. Step 1 asks *"Have you submitted this assignment?"* with two required attestation checkboxes, optional professor note (up to 300 chars), and a disabled CTA until checked (**"Yes, I have submitted"**).
  2. Step 2 displays a final lock warning (noting `(Late)` when past due) before recording the timestamp and receipt ID.
- **Submission Receipt:** Displays tabular receipt ID, assignment details, student info, timestamp, and optional professor note, with isolated **`@media print`** receipt printing (always forces crisp light ink/background on paper even when Dark Mode is active).
- **Persistent Notifications (`StudentNotificationBell`):** Top-bar bell icon with unread counter badge strictly scoped to the logged-in student (`recipientId === currentUser.id`). Supports `Mark all read`, marks individual notifications read and opens the linked assignment on click, handles `Escape`/outside clicks, and persists across refreshes and browser tabs.
- **Archive:** Completed coursework pre-filtered to `Submitted` with search and receipt access.

### Admin / Faculty Console (`Dashboard · Assignments · Students`)
- **Strict Creator-Based Isolation:** Each instructor sees, edits, monitors, and deletes **only** the assignments they created (`AD-01` cannot access `AD-02`'s assignments, even via direct URL).
- **Dashboard:** Dynamically calculated KPIs (`My Assignments`, `Class Completion %`, `Assigned Students`, `Overdue Submissions`), fixed-width horizontal completion bar chart with legend, multi-segment SVG donut chart, and overdue follow-up reminder rows that send real persistent student notifications.
- **Assignment Management (CRUD):** Search, cohort filter (`All`, `All Students`, `Selected`), sort dropdown, desktop table + mobile stacked cards, **Create / Edit** slide-over drawer (mobile bottom sheet) with repeatable Drive link rows (Display Label + HTTPS Drive/Docs URL or Demo placeholder, stable unique row keys), **All Students** vs. **Selected Students** allocation, warning when unassigning a student with an existing submission, and destructive **Delete** confirmation modal stating downstream impact.
- **Individual Assignment Monitoring:** Breadcrumb, `Edit` & formula-safe **CSV Export**, summary strip, filter pills, tracking table displaying **every assigned student** (`Submitted` / `Pending` / `Overdue`, timestamp, `View Receipt` reusing the shared receipt modal, `Remind` / `Remind All Overdue` / `Send Cohort Reminder`), and *Waiting for submissions* empty state.
- **Students Overview:** All 5 seeded students with assigned/submitted/pending/overdue counts, completion percentages scoped strictly to the logged-in admin's own assignments, and targeted `Remind` buttons.

### Admin-to-Student Notification System
- **`notificationService.js`:** Safely reads/writes `joineazy_notifications_v1` in `localStorage` and recovers cleanly from missing or corrupted JSON.
- **`NotificationContext.jsx` + `useNotifications.js`:** Exposes `sendNotifications`, `getNotificationsForUser(userId)` (strict `recipientId` filtering, newest first), `markAsRead(id, userId)` (ownership-checked), and `markAllAsRead(userId)`, with cross-tab `window` `storage` event synchronization.
- **`StudentNotificationBell.jsx`:** Reads only the active student's notifications, renders unread badge, and lets students jump straight to the referenced assignment.
- **Wired Admin Triggers:** Dashboard overdue `Send Reminder`, Monitoring per-student `Remind`, `Remind All Overdue`, empty-state `Send Cohort Reminder`, and Students Overview `Remind`.

### Dark Mode, Modals, Accessibility & Subtle Animations
- **Dark Mode (`joineazy_theme_v1`):** Central `ThemeContext` + `useTheme` hook + accessible `ThemeToggle` (`aria-pressed`, `aria-label`, multi-tab sync) across Login, Student Portal, and Admin Console (desktop sidebar, tablet icon rail, mobile header). A synchronous inline pre-paint script in `index.html` sets `data-theme` before paint to prevent a light-theme flash. Dark palette uses `#111614` canvas, `#18211E` surfaces, `#F2F0EB` primary ink, and `#2A3632` borders while preserving official Google Drive brand icon colors, always-dark Archival Spruce sidebar (`#0E1C17`), and light-forced receipt printing.
- **Viewport-Safe Portal Modals & Drawers:** `ModalShell` and `AssignmentFormDrawer` mount into `document.body` via `createPortal` so `position: fixed; inset: 0` always anchors to the real viewport (`100dvh`), unaffected by ancestor CSS transforms. `ModalShell` enforces a flex-column layout with `shrink-0` header, `min-h-0 flex-1 overflow-y-auto` body, and `shrink-0 relative z-[1]` sibling footer.
- **Accessibility:**
  - `text-text-ash` calibrated for WCAG AA (≥ 4.5:1) contrast in both Light (`#646973`) and Dark (`#95A29B`) themes.
  - Keyboard **Skip to main content** link (`.je-skip-link`) targeting `#student-main` / `#admin-main`.
  - Reusable `useFocusTrap` hook trapping `Tab` / `Shift+Tab` inside `ModalShell`, `AssignmentFormDrawer`, and the mobile Admin drawer, restoring focus to the triggering element on close.
  - `Escape`-key dismissal (`useEscapeKey`), explicit `<label htmlFor>` associations, semantic ARIA roles (`dialog`, `aria-modal`, `combobox`, `listbox`, `option`, `alert`, `status`, `aria-live="polite"`, `progressbar`), and visible `:focus-visible` pine rings.
- **Restrained Animations:** Subtle `@keyframes` entrances for route content (`220ms`, `backwards` fill mode so no lingering transform creates a containing block), modals (`190ms`), slide-over drawers (`210ms`), mobile sheets (`220ms`), and toasts (`180ms`), all automatically disabled under `@media (prefers-reduced-motion: reduce)`.

---

## Component Architecture

| Layer | Directory | Responsibility |
| :--- | :--- | :--- |
| **Layouts** | `src/layouts/` | Role-specific persistent shells: `StudentLayout` (64px top bar + mobile bottom nav + notification bell) and `AdminLayout` (flush Archival Spruce sidebar + 64px tablet icon rail + mobile slide-over drawer). |
| **Pages** | `src/pages/{auth,student,admin}/` | Route-level screens: `LoginPage`; Student (`Overview`, `Assignments`, `AssignmentDetail`, `Archive`); Admin (`Dashboard`, `Assignments`, `AssignmentMonitoring`, `Students`). |
| **Reusable Components** | `src/components/common/` | Shared UI primitives: `AccountSearchSelect`, `Avatar`, `DriveLinkChip` (`DriveLinkPill` + `DriveLinkCard`), `ErrorBoundary`, `Logo`, `ModalShell`, `ProgressRing`, `ProtectedRoute`, `PublicOnlyRoute`, `StatusBadge`, `ThemeToggle`. |
| **Domain Components** | `src/components/{student,admin}/` | Student (`AssignmentRowCard`, `StudentEmptyState`, `StudentNotificationBell`, `SubmissionFlowModal`, `SubmissionReceiptModal`) and Admin (`AdminEmptyState`, `AssignmentFormDrawer`, `DeleteAssignmentModal`). |
| **Context Providers** | `src/context/` | Global state providers paired with standalone `*ContextValue.js` files for clean Fast Refresh: `ThemeProvider`, `AuthProvider`, `AssignmentProvider`, `NotificationProvider`, `ToastProvider`. |
| **Custom Hooks** | `src/hooks/` | Ergonomic accessors & behavior hooks: `useAuth`, `useAssignments`, `useNotifications`, `useTheme`, `useToast`, `useEscapeKey`, `useFocusTrap`. |
| **Services** | `src/services/` | Browser-storage persistence adapters & validation: `authService`, `assignmentService`, `submissionService`, `notificationService`. |
| **Data & Utilities** | `src/data/`, `src/utils/` | Canonical seeded users & assignments (`users.js`, `assignments.js`) and pure helpers (`constants.js`, `assignmentUtils.js`, `adminUtils.js`, `demoReset.js`) for filtering, sorting, calendar-day deadline math, progress math, Drive URL validation, formula-safe CSV export, and explicit demo data reset. |

---

## Tech Stack (Installed Dependencies)

- **UI & Routing:** `react@^19.1.0`, `react-dom@^19.1.0`, `react-router-dom@^7.6.0`
- **Icons:** `lucide-react@^0.511.0`
- **Styling:** `tailwindcss@^4.1.7`, `@tailwindcss/vite@^4.1.7`
- **Build & Dev Server:** `vite@^6.3.5` (resolved `6.4.6`), `@vitejs/plugin-react@^4.4.1`
- **Linting:** `eslint@^9.25.0`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`
- **Automated Testing:** Node.js built-in `node:test` + `node:assert/strict` (zero extra test dependencies)
- **Persistence:** Browser `localStorage` & `sessionStorage` (no backend or external database)

> **Note:** Vitest, React Testing Library, and Prettier are **not** installed. Tests run natively via `npm test` (`node --test`).

---

## Seeded Accounts

Any non-empty password works for a seeded email matching the selected portal tab (selecting an account via `AccountSearchSelect` auto-fills demo credentials).

### Admin (Professor) Accounts

| ID | Name | Email | Seeded Assignments Owned |
| :--- | :--- | :--- | :--- |
| `AD-01` | Dr. Ananya Rao | `ananya.rao@joineazy.edu` | `CS-401`, `CS-405`, `CS-412` |
| `AD-02` | Prof. David Miller | `david.miller@joineazy.edu` | `SE-310`, `SE-302` |

### Student Accounts

| ID | Name | Email | Initial Seeded Progress |
| :--- | :--- | :--- | :--- |
| `ST-2026-01` | Aarav Sharma | `aarav.sharma@joineazy.edu` | 3 / 5 Submitted (60%) |
| `ST-2026-02` | Maya Patel | `maya.patel@joineazy.edu` | 5 / 5 Submitted (100%) |
| `ST-2026-03` | Liam O'Connor | `liam.oconnor@joineazy.edu` | 2 / 4 Submitted (50%, 1 Overdue) |
| `ST-2026-04` | Sofia Martinez | `sofia.martinez@joineazy.edu` | 2 / 4 Submitted (50%, 1 Overdue) |
| `ST-2026-05` | Noah Kim | `noah.kim@joineazy.edu` | 3 / 5 Submitted (60%) |

**Seeded Class Rollup:** `15 Submitted + 6 Pending + 2 Overdue = 23 assigned slots → 65.2%`  
*(The 5 seeded assignments reference 7 configured `https://docs.google.com/...` document and spreadsheet links via `isDemoPlaceholder: false`; please confirm each external link's public sharing permissions in Google Drive. Unlinked or placeholder items continue to render honestly as non-clickable **Demo** badges, and valid `https://drive.google.com/...` or `https://docs.google.com/...` URLs can be configured via Create/Edit Assignment.)*

---

## Getting Started

### Prerequisites
- Node.js 18+ (developed on Node `v24.14.1`)
- npm

### Installation & Local Dev

The React application lives inside the **`frontend/`** directory.

```bash
git clone https://github.com/itzsonu/joineazy-assignment-dashboard.git
cd joineazy-assignment-dashboard/frontend
npm install
npm run dev
```

Open **http://localhost:5173/** in your browser.

### Scripts (run from `frontend/`)

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create production build in `frontend/dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across all `.js` and `.jsx` files |
| `npm test` | Run the **22 automated tests** in `frontend/tests/joineazy.test.mjs` using built-in `node:test` |

### Vercel Deployment Note

Because the React application resides in `frontend/`, configure the Vercel project's **Root Directory** setting to `frontend`. The SPA rewrite configuration (`/(.*) → /index.html`) is stored in `frontend/vercel.json`.

### Automated Test Suite (`tests/joineazy.test.mjs`)

22 tests organized into 5 suites (no external test framework required):
1. **Authentication & Remember Me Persistence (4 tests):** verifies 2 Admins / 5 Students, input validation & cross-role sign-in rejection, `localStorage` vs. `sessionStorage` switching/logout cleanup, and corrupted storage recovery.
2. **Student & Admin Data Isolation (2 tests):** verifies reconciled class totals (`15 / 6 / 2 = 23` slots; `AD-01` 61.5%, `AD-02` 70%), `CS-412` hidden from unassigned students, and strict chronological sorting.
3. **Assignment CRUD & Submission Persistence (1 test):** verifies create propagation, edit preserving submissions & notes, cross-student isolation, and permanent deletion of submission records across reload.
4. **Deadline, Seed, Normalization & Reset Behaviour (9 tests):** verifies calendar-day deadline labels (including invalid dates, month/year boundaries, and Admin `daysOverdue` parity), relative seed stability across refresh, legacy seed-date migration preserving user-created/edited items, corrupted JSON recovery persistence, deterministic unique IDs for duplicate link labels, legacy normalization defaults (`driveLinks`, `rubric`, `description`), and scoped `resetDemoData()` preserving unrelated storage keys.
5. **Security, Validation, Theme, Accessibility & Deployment Checks (6 tests):** verifies CSV formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`) + RFC-4180 quote escaping, fake Drive URL rejection vs. valid HTTPS Drive/Docs acceptance, seeded assignment Drive URL validation, dark theme tokens / pre-paint script / `@media print` / `prefers-reduced-motion` / `vercel.json` rewrite, WCAG AA (≥ 4.5:1) contrast math for both themes, and persistent per-student notification storage & corruption recovery.

---

## Browser Storage Keys & Reset

| Key | Storage | Purpose |
| :--- | :--- | :--- |
| `joineazy_auth_session_v1` | `localStorage` (Remember me checked) or `sessionStorage` (unchecked) | Active authenticated session `{ userId, role, rememberMe, signedInAt }` |
| `joineazy_assignments_v1` | `localStorage` | Full persisted assignments list (seeded on first load) |
| `joineazy_submissions_v1` | `localStorage` | Full snapshot of confirmed submissions (`{ __full: true, records }`) so deleted assignment records stay removed across refreshes |
| `joineazy_notifications_v1` | `localStorage` | Persistent Admin-to-Student reminders filtered by `recipientId` |
| `joineazy_theme_v1` | `localStorage` | Selected UI theme (`light` or `dark`) |
| `joineazy_seed_version_v1` | `localStorage` | Seed migration/version marker; prevents repeated date regeneration |

The top-level error fallback provides an explicit **Reset Demo Data** action. It clears only Joineazy application keys (assignments, submissions, notifications, authentication, seed version, and theme), preserves unrelated browser storage, clears the sessionStorage authentication state, and returns to `/login`. The theme is intentionally reset to the system/default light theme rather than preserving a previous preference.

---

## Folder Structure

```text
joineazy/
├── .gitignore
├── README.md
└── frontend/
    ├── public/
    │   └── favicon.svg
    ├── src/
    │   ├── assets/
    │   │   ├── icons/
    │   │   │   ├── GoogleDriveIcon.jsx
    │   │   │   └── index.js
    │   │   └── illustrations/
    │   │       ├── EmptyTrayIllustration.jsx
    │   │       └── index.js
    │   ├── components/
    │   │   ├── admin/
    │   │   │   ├── AdminEmptyState.jsx
    │   │   │   ├── AssignmentFormDrawer.jsx
    │   │   │   ├── DeleteAssignmentModal.jsx
    │   │   │   └── index.js
    │   │   ├── common/
    │   │   │   ├── AccountSearchSelect.jsx
    │   │   │   ├── Avatar.jsx
    │   │   │   ├── DriveLinkChip.jsx
    │   │   │   ├── ErrorBoundary.jsx
    │   │   │   ├── Logo.jsx
    │   │   │   ├── ModalShell.jsx
    │   │   │   ├── ProgressRing.jsx
    │   │   │   ├── ProtectedRoute.jsx
    │   │   │   ├── PublicOnlyRoute.jsx
    │   │   │   ├── StatusBadge.jsx
    │   │   │   ├── ThemeToggle.jsx
    │   │   │   └── index.js
    │   │   └── student/
    │   │       ├── AssignmentRowCard.jsx
    │   │       ├── StudentEmptyState.jsx
    │   │       ├── StudentNotificationBell.jsx
    │   │       ├── SubmissionFlowModal.jsx
    │   │       ├── SubmissionReceiptModal.jsx
    │   │       └── index.js
    │   ├── context/
    │   │   ├── AssignmentContext.jsx
    │   │   ├── assignmentContextValue.js
    │   │   ├── AuthContext.jsx
    │   │   ├── authContextValue.js
    │   │   ├── NotificationContext.jsx
    │   │   ├── notificationContextValue.js
    │   │   ├── ThemeContext.jsx
    │   │   ├── themeContextValue.js
    │   │   ├── ToastContext.jsx
    │   │   ├── toastContextValue.js
    │   │   └── index.js
    │   ├── data/
    │   │   ├── assignments.js
    │   │   ├── users.js
    │   │   └── index.js
    │   ├── hooks/
    │   │   ├── useAssignments.js
    │   │   ├── useAuth.js
    │   │   ├── useEscapeKey.js
    │   │   ├── useFocusTrap.js
    │   │   ├── useNotifications.js
    │   │   ├── useTheme.js
    │   │   ├── useToast.js
    │   │   └── index.js
    │   ├── layouts/
    │   │   ├── AdminLayout.jsx
    │   │   ├── StudentLayout.jsx
    │   │   └── index.js
    │   ├── pages/
    │   │   ├── admin/
    │   │   │   ├── AdminAssignmentMonitoringPage.jsx
    │   │   │   ├── AdminAssignmentsPage.jsx
    │   │   │   ├── AdminDashboardPage.jsx
    │   │   │   ├── AdminStudentsPage.jsx
    │   │   │   └── index.js
    │   │   ├── auth/
    │   │   │   ├── LoginPage.jsx
    │   │   │   └── index.js
    │   │   └── student/
    │   │       ├── StudentArchivePage.jsx
    │   │       ├── StudentAssignmentDetailPage.jsx
    │   │       ├── StudentAssignmentsPage.jsx
    │   │       ├── StudentOverviewPage.jsx
    │   │       └── index.js
    │   ├── services/
    │   │   ├── assignmentService.js
    │   │   ├── authService.js
    │   │   ├── notificationService.js
    │   │   ├── submissionService.js
    │   │   └── index.js
    │   ├── utils/
    │   │   ├── adminUtils.js
    │   │   ├── assignmentUtils.js
    │   │   ├── constants.js
    │   │   ├── demoReset.js
    │   │   └── index.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── tests/
    │   └── joineazy.test.mjs
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    ├── vercel.json
    └── vite.config.js
```

---

## Design Decisions (UI/UX Spec v2.0 — *Editorial Academic Clarity*)

- **Light Palette (canonical v2.0):** Warm Ivory canvas (`#FAF9F6`), Soft Linen troughs (`#EFECE6`), Pure White surfaces (`#FFFFFF`), Sandstone hairline borders (`#E8E5DF`), Deep Forest Pine (`#1E4D40`), Archival Spruce (`#173B31`), and Warm Terracotta (`#C8643C`).
- **Dark Palette (`[data-theme="dark"]`):** Deep Pine-Charcoal canvas (`#111614`), Spruce-Slate surfaces (`#18211E`), Warm Parchment ink (`#F2F0EB`), and muted borders (`#2A3632`). Light Mode remains unchanged.
- **Role Differentiation:** Airy horizontal **top bar** + soft sage `STUDENT` badge for Students vs. flush edge-to-edge **Archival Spruce sidebar** + terracotta `FACULTY` badge for Admins — clearly distinct roles sharing one cohesive product identity.
- **Typography:** `Source Serif 4` editorial display headings, `Plus Jakarta Sans` UI copy, `JetBrains Mono` lining tabular IDs & course codes (`CS-401`, `SUB-401-A9`).
- **Safety & Deployment:** Formula-injection-safe CSV export (`escapeCsvCell`), isolated light-forced `@media print` receipt styling, honest non-clickable Demo badges for unlinked Drive placeholders, and `vercel.json` SPA rewrite for `/student/*` and `/admin/*` deep links.
- **Why Context API for Shared State:** Cross-cutting concerns (theme, authentication, assignments/submissions, notifications, toasts) fit cleanly into React Context paired with custom hooks and standalone `*ContextValue.js` files for Fast Refresh, avoiding unnecessary state-library dependencies in a focused frontend app.
- **Why Services Are Separated From UI:** Isolating `localStorage` / `sessionStorage` reads, JSON recovery, normalization, and seed-date migration inside `src/services/*` keeps page components declarative, makes domain logic directly unit-testable under `node:test`, and simplifies swapping in real HTTP APIs later.
- **Why `localStorage` in This Prototype:** With no backend required, versioned browser storage (`joineazy_*_v1`) preserves seeded demo state, user-created assignments, confirmed submissions, reminders, and theme preferences across refreshes and browser tabs (`storage` events).
- **Creator-Based Admin Isolation:** Every assignment records `instructorId`; `resolveAdminAssignments` and route-level checks filter strictly to `assignment.instructorId === currentUser.id`, preventing `AD-01` and `AD-02` from viewing or modifying each other's coursework.
- **Composite Submission Keying (`assignmentId::studentId`):** Keying submissions by `${assignmentId}::${studentId}` gives O(1) lookups per student/assignment slot, prevents duplicate records, preserves existing submissions during assignment edits, and guarantees clean pruning when an assignment is deleted.
- **Two-Step Submission Confirmation:** Requiring attestation checkboxes + a separate final confirmation dialog protects students from accidental clicks when locking an immutable timestamp and generating a submission receipt (and truthfully records submission without claiming an instructor notification is sent).
- **Recipient-Scoped Notifications:** Every reminder stores `recipientId`, and `NotificationContext` enforces `recipientId === currentUser.id` on read and mark-read operations so students only ever see reminders addressed to them.
- **ErrorBoundary & Explicit Demo Reset Recovery:** A top-level `ErrorBoundary` prevents blank-screen crashes (hiding stack traces in production) and offers `Retry` plus an explicit `Reset Demo Data` button (`demoReset.js`) that removes only Joineazy keys from `localStorage`/`sessionStorage` (including `joineazy_theme_v1`) without clearing unrelated browser data.
- **Synchronous Hydration (Loading States):** Because `localStorage` reads are synchronous, Joineazy avoids artificial `setTimeout` delays or fake page-level skeletons; genuine button-level loading states are preserved during mock auth submission, final submission confirmation, and destructive actions.
