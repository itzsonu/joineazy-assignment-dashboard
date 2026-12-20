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
- **Submission Receipt:** Displays tabular receipt ID, assignment details, student info, timestamp, and optional professor note, with isolated **`@media print`** receipt printing.
- **Archive:** Completed coursework pre-filtered to `Submitted` with search and receipt access.

### Admin / Faculty Console (`Dashboard · Assignments · Students`)
- **Strict Creator-Based Isolation:** Each instructor sees, edits, monitors, and deletes **only** the assignments they created (`AD-01` cannot access `AD-02`'s assignments, even via direct URL).
- **Dashboard:** Dynamically calculated KPIs (`My Assignments`, `Class Completion %`, `Assigned Students`, `Overdue Submissions`), fixed-width horizontal completion bar chart with legend, multi-segment SVG donut chart, and overdue follow-up reminder rows.
- **Assignment Management (CRUD):** Search, cohort filter (`All`, `All Students`, `Selected`), sort dropdown, desktop table + mobile stacked cards, **Create / Edit** slide-over drawer (mobile bottom sheet) with repeatable Drive link rows (Display Label + HTTPS Drive/Docs URL or Demo placeholder), **All Students** vs. **Selected Students** allocation, warning when unassigning a student with an existing submission, and destructive **Delete** confirmation modal stating downstream impact.
- **Individual Assignment Monitoring:** Breadcrumb, `Edit` & formula-safe **CSV Export**, summary strip, filter pills, tracking table displaying **every assigned student** (`Submitted` / `Pending` / `Overdue`, timestamp, `View Receipt` reusing the shared receipt modal, `Remind` / `Remind All Overdue`), and *Waiting for submissions* empty state.
- **Students Overview:** All 5 seeded students with assigned/submitted/pending/overdue counts and completion percentages scoped strictly to the logged-in admin's own assignments.

---

## Tech Stack (Installed Dependencies)

- **UI & Routing:** `react@^19.1.0`, `react-dom@^19.1.0`, `react-router-dom@^7.6.0`
- **Icons:** `lucide-react@^0.511.0`
- **Styling:** `tailwindcss@^4.1.7`, `@tailwindcss/vite@^4.1.7`
- **Build & Dev Server:** `vite@^6.3.5` (resolved `6.4.6`), `@vitejs/plugin-react@^4.4.1`
- **Linting:** `eslint@^9.25.0`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`
- **Persistence:** Browser `localStorage` & `sessionStorage` (no backend or external database)

> **Note:** Vitest, React Testing Library, and Prettier are **not** installed in this project. Use the commands listed under **Scripts** below.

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

---

## Browser Storage Keys & Reset

| Key | Storage | Purpose |
| :--- | :--- | :--- |
| `joineazy_auth_session_v1` | `localStorage` (Remember me checked) or `sessionStorage` (unchecked) | Active authenticated session `{ userId, role, rememberMe, signedInAt }` |
| `joineazy_assignments_v1` | `localStorage` | Full persisted assignments list (seeded on first load) |
| `joineazy_submissions_v1` | `localStorage` | Full snapshot of confirmed submissions (`{ __full: true, records }`) so deleted assignment records stay removed across refreshes |

To reset all demo data back to the initial seeded state, run in the browser DevTools console:

```js
['joineazy_auth_session_v1', 'joineazy_assignments_v1', 'joineazy_submissions_v1'].forEach((k) => {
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
│   │   ├── common/                 # Avatar, DriveLinkChip, Logo, ModalShell, ProgressRing, ProtectedRoute, PublicOnlyRoute, StatusBadge
│   │   ├── student/                # AssignmentRowCard, StudentEmptyState, SubmissionFlowModal, SubmissionReceiptModal
│   │   └── admin/                  # AdminEmptyState, AssignmentFormDrawer, DeleteAssignmentModal
│   ├── context/                    # AuthContext, AssignmentContext, ToastContext (+ standalone *ContextValue.js files)
│   ├── data/                       # users.js, assignments.js (canonical seeded dataset)
│   ├── hooks/                      # useAuth, useAssignments, useToast, useEscapeKey
│   ├── layouts/                    # StudentLayout (top bar + mobile bottom nav), AdminLayout (flush Spruce sidebar + rail + mobile drawer)
│   ├── pages/
│   │   ├── auth/                   # LoginPage.jsx
│   │   ├── student/                # StudentOverviewPage, StudentAssignmentsPage, StudentAssignmentDetailPage, StudentArchivePage
│   │   └── admin/                  # AdminDashboardPage, AdminAssignmentsPage, AdminAssignmentMonitoringPage, AdminStudentsPage
│   ├── services/                   # authService.js, assignmentService.js, submissionService.js
│   ├── utils/                      # constants.js, assignmentUtils.js, adminUtils.js
│   ├── App.jsx                     # Router & provider composition
│   ├── index.css                   # Tailwind v4 @theme tokens, base styles & @media print receipt isolation
│   └── main.jsx                    # React root entry point
├── eslint.config.js
├── index.html                      # Google Fonts (Source Serif 4, Plus Jakarta Sans, JetBrains Mono)
├── package.json
├── vercel.json                     # SPA rewrite fallback for /student/* and /admin/* routes
└── vite.config.js
```

---

## Design Decisions (UI/UX Spec v2.0 — *Editorial Academic Clarity*)

- **Palette:** Warm Ivory canvas (`#FAF9F6`), Soft Linen troughs (`#EFECE6`), Pure White surfaces (`#FFFFFF`), Sandstone hairline borders (`#E8E5DF`), Deep Forest Pine (`#1E4D40`), Archival Spruce (`#173B31`), and Warm Terracotta (`#C8643C`).
- **Role Differentiation:** Airy horizontal **top bar** + soft sage `STUDENT` badge for Students vs. flush edge-to-edge **Archival Spruce sidebar** + terracotta `FACULTY` badge for Admins — clearly distinct roles sharing one cohesive product identity.
- **Typography:** `Source Serif 4` editorial display headings, `Plus Jakarta Sans` UI copy, `JetBrains Mono` lining tabular IDs & course codes (`CS-401`, `SUB-401-A9`).
- **Safety & Accessibility:** Status always combines color + dot + explicit label (`Submitted`, `Pending`, `Overdue`), `:focus-visible` pine rings, `Escape` modal dismissal, `prefers-reduced-motion` support, formula-injection-safe CSV export (`escapeCsvCell`), and isolated `@media print` receipt printing.
- **Deployment Ready:** `vercel.json` rewrites all routes to `/index.html` so direct visits and refreshes on `/student/*` and `/admin/*` work cleanly on Vercel.
