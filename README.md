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

### Authentication & Role Management
- Split editorial dual-role login (**Student Portal** and **Faculty Admin** tabs) with quick seeded account picker.
- Inline email/password validation, role-mismatch detection, loading spinner, password visibility toggle, and demo University SSO button for faculty.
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
- **Archive:** Completed coursework pre-filtered to `Submitted` with search and receipt access.

### Admin / Faculty Console (`Dashboard · Assignments · Students`)
- **Strict Creator-Based Isolation:** Each instructor sees, edits, monitors, and deletes **only** the assignments they created (`AD-01` cannot access `AD-02`'s assignments, even via direct URL).
- **Dashboard:** Dynamically calculated KPIs (`My Assignments`, `Class Completion %`, `Assigned Students`, `Overdue Submissions`), fixed-width horizontal completion bar chart with legend, multi-segment SVG donut chart, and overdue follow-up reminder rows.
- **Assignment Management (CRUD):** Search, cohort filter (`All`, `All Students`, `Selected`), sort dropdown, desktop table + mobile stacked cards, **Create / Edit** slide-over drawer (mobile bottom sheet) with repeatable Drive link rows (Display Label + HTTPS Drive/Docs URL or Demo placeholder, stable unique row keys), **All Students** vs. **Selected Students** allocation, warning when unassigning a student with an existing submission, and destructive **Delete** confirmation modal stating downstream impact.
- **Individual Assignment Monitoring:** Breadcrumb, `Edit` & formula-safe **CSV Export**, summary strip, filter pills, tracking table displaying **every assigned student** (`Submitted` / `Pending` / `Overdue`, timestamp, `View Receipt` reusing the shared receipt modal, `Remind` / `Remind All Overdue`), and *Waiting for submissions* empty state.
- **Students Overview:** All 5 seeded students with assigned/submitted/pending/overdue counts and completion percentages scoped strictly to the logged-in admin's own assignments.

### Dark Mode, Accessibility & Subtle Animations
- **Dark Mode (`joineazy_theme_v1`):** Central `ThemeContext` + `useTheme` hook + accessible `ThemeToggle` (`aria-pressed`, `aria-label`, multi-tab sync) across Login, Student Portal, and Admin Console (desktop sidebar, tablet icon rail, mobile header). A synchronous inline pre-paint script in `index.html` applies `data-theme` before paint to prevent a light-theme flash on reload. Dark palette uses `#111614` canvas, `#18211E` surfaces, `#F2F0EB` primary ink, and `#2A3632` borders while preserving the official Google Drive brand icon colors, always-dark Archival Spruce sidebar (`#0E1C17`), and crisp light-mode receipt printing.
- **Accessibility:**
  - `text-text-ash` calibrated for WCAG AA (≥ 4.5:1) contrast in both Light (`#646973`) and Dark (`#95A29B`) themes.
  - Keyboard **Skip to main content** link (`.je-skip-link`) targeting `#student-main` / `#admin-main`.
  - Reusable `useFocusTrap` hook trapping `Tab` / `Shift+Tab` inside `ModalShell`, `AssignmentFormDrawer`, and the mobile Admin drawer, restoring focus to the triggering element on close.
  - `Escape`-key dismissal (`useEscapeKey`), explicit `<label htmlFor>` associations, semantic ARIA roles (`dialog`, `aria-modal`, `alert`, `status`, `aria-live="polite"`, `progressbar`), and visible `:focus-visible` pine rings.
- **Restrained Animations:** Subtle `@keyframes` entrances for route content (`220ms`), modals (`190ms`), slide-over drawers (`210ms`), mobile sheets (`220ms`), and toasts (`180ms`), all automatically disabled under `@media (prefers-reduced-motion: reduce)`.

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

Any non-empty password works for a seeded email matching the selected portal tab (selecting a seeded card auto-fills demo credentials).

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
*(Google Drive links on the 5 seeded assignments are intentionally flagged as non-clickable **Demo** placeholders with `url: null` so no fabricated external URLs are shipped. Real `https://drive.google.com/...` or `https://docs.google.com/...` share URLs can be entered via Edit or Create Assignment.)*

---

## Getting Started

### Prerequisites
- Node.js 18+ (developed on Node `v24.14.1`)
- npm

### Installation & Local Dev

```bash
git clone https://github.com/itzsonu/joineazy-assignment-dashboard.git
cd joineazy-assignment-dashboard
npm install
npm run dev
```

Open **http://localhost:5173/** in your browser.

### Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across all `.js` and `.jsx` files |
| `npm test` | Run the 11 automated tests in `tests/joineazy.test.mjs` using built-in `node:test` |

### Automated Test Suite (`tests/joineazy.test.mjs`)

11 tests organized into 4 suites (no external test framework required):
1. **Authentication & Remember Me Persistence (4 tests):** verifies 2 Admins / 5 Students, input validation & cross-role sign-in rejection, `localStorage` vs. `sessionStorage` switching/logout cleanup, and corrupted storage recovery.
2. **Student & Admin Data Isolation (2 tests):** verifies reconciled class totals (`15 / 6 / 2 = 23` slots; `AD-01` 61.5%, `AD-02` 70%), `CS-412` hidden from unassigned students, and strict chronological sorting.
3. **Assignment CRUD & Submission Persistence (1 test):** verifies create propagation, edit preserving submissions & notes, cross-student isolation, and permanent deletion of submission records across reload.
4. **Security, Validation, Theme, Accessibility & Deployment Checks (4 tests):** verifies CSV formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`) + RFC-4180 quote escaping, fake Drive URL rejection vs. valid HTTPS Drive/Docs acceptance, dark theme tokens / pre-paint script / `@media print` / `prefers-reduced-motion` / `vercel.json` rewrite, and WCAG AA (≥ 4.5:1) contrast math for both themes.

---

## Browser Storage Keys & Reset

| Key | Storage | Purpose |
| :--- | :--- | :--- |
| `joineazy_auth_session_v1` | `localStorage` (Remember me checked) or `sessionStorage` (unchecked) | Active authenticated session `{ userId, role, rememberMe, signedInAt }` |
| `joineazy_assignments_v1` | `localStorage` | Full persisted assignments list (seeded on first load) |
| `joineazy_submissions_v1` | `localStorage` | Full snapshot of confirmed submissions (`{ __full: true, records }`) so deleted assignment records stay removed across refreshes |
| `joineazy_theme_v1` | `localStorage` | Selected UI theme (`light` or `dark`) |

To reset all demo data and theme preference back to defaults, run in the browser DevTools console:

```js
[
  'joineazy_auth_session_v1',
  'joineazy_assignments_v1',
  'joineazy_submissions_v1',
  'joineazy_theme_v1',
].forEach((k) => {
  localStorage.removeItem(k);
  sessionStorage.removeItem(k);
});
location.reload();
```

---

## Folder Structure

```text
joineazy/
├── public/
│   └── favicon.svg                 # Canonical interlocking bookmark-check monogram
├── src/
│   ├── assets/
│   │   ├── icons/                  # GoogleDriveIcon.jsx
│   │   └── illustrations/          # EmptyTrayIllustration.jsx
│   ├── components/
│   │   ├── common/                 # Avatar, DriveLinkChip, Logo, ModalShell, ProgressRing, ProtectedRoute, PublicOnlyRoute, StatusBadge, ThemeToggle
│   │   ├── student/                # AssignmentRowCard, StudentEmptyState, SubmissionFlowModal, SubmissionReceiptModal
│   │   └── admin/                  # AdminEmptyState, AssignmentFormDrawer, DeleteAssignmentModal
│   ├── context/                    # AuthContext, AssignmentContext, ThemeContext, ToastContext (+ standalone *ContextValue.js files)
│   ├── data/                       # users.js, assignments.js (canonical seeded dataset)
│   ├── hooks/                      # useAuth, useAssignments, useTheme, useToast, useEscapeKey, useFocusTrap
│   ├── layouts/                    # StudentLayout (top bar + mobile bottom nav), AdminLayout (flush Spruce sidebar + rail + mobile drawer)
│   ├── pages/
│   │   ├── auth/                   # LoginPage.jsx
│   │   ├── student/                # StudentOverviewPage, StudentAssignmentsPage, StudentAssignmentDetailPage, StudentArchivePage
│   │   └── admin/                  # AdminDashboardPage, AdminAssignmentsPage, AdminAssignmentMonitoringPage, AdminStudentsPage
│   ├── services/                   # authService.js, assignmentService.js, submissionService.js
│   ├── utils/                      # constants.js, assignmentUtils.js, adminUtils.js
│   ├── App.jsx                     # Router & provider composition
│   ├── index.css                   # Tailwind v4 @theme light/dark tokens, keyframes, skip link & @media print receipt isolation
│   └── main.jsx                    # React root entry point
├── tests/
│   └── joineazy.test.mjs           # 11 automated tests using built-in node:test
├── eslint.config.js
├── index.html                      # Pre-paint theme bootstrap + Google Fonts
├── package.json
├── vercel.json                     # SPA rewrite fallback for /student/* and /admin/* routes
└── vite.config.js
```

---

## Design Decisions (UI/UX Spec v2.0 — *Editorial Academic Clarity*)

- **Light Palette (canonical v2.0):** Warm Ivory canvas (`#FAF9F6`), Soft Linen troughs (`#EFECE6`), Pure White surfaces (`#FFFFFF`), Sandstone hairline borders (`#E8E5DF`), Deep Forest Pine (`#1E4D40`), Archival Spruce (`#173B31`), and Warm Terracotta (`#C8643C`).
- **Dark Palette (`[data-theme="dark"]`):** Deep Pine-Charcoal canvas (`#111614`), Spruce-Slate surfaces (`#18211E`), Warm Parchment ink (`#F2F0EB`), and muted borders (`#2A3632`). Light Mode remains unchanged.
- **Role Differentiation:** Airy horizontal **top bar** + soft sage `STUDENT` badge for Students vs. flush edge-to-edge **Archival Spruce sidebar** + terracotta `FACULTY` badge for Admins — clearly distinct roles sharing one cohesive product identity.
- **Typography:** `Source Serif 4` editorial display headings, `Plus Jakarta Sans` UI copy, `JetBrains Mono` lining tabular IDs & course codes (`CS-401`, `SUB-401-A9`).
- **Safety & Deployment:** Formula-injection-safe CSV export (`escapeCsvCell`), isolated light-forced `@media print` receipt styling, honest non-clickable Demo Drive placeholders, and `vercel.json` SPA rewrite for `/student/*` and `/admin/*` deep links.
