# Joineazy — Assignment & Review Dashboard (Task 1)

A responsive dashboard for a student-assignment system with two roles: **Student** and **Admin (Professor)**. Built with **React.js** and **Tailwind CSS**, with no backend. Data is persisted in `localStorage` and survives page refresh.

This project was built for the **Joineazy Frontend Intern Assignment — Task 1**.

---

## Live Links

- **GitHub Repository:** `<https://github.com/your-username/your-repo-name>`
- **Deployed Link:** `<https://your-deployed-link.vercel.app>`
- **Demo Video:** `<https://loom.com/your-demo-video-or-google-drive-link>`
- **Submission PDF:** `FullName-Task1.pdf`

> The submission PDF should contain the GitHub link, deployed link, and demo video link.

---

## What This App Does

The app provides a mock login / role switcher with seeded users. Each user sees only their own data.

### Student View

- Lists assignments assigned to the logged-in student.
- Each assignment shows:
  - Title
  - Description
  - Due date
  - Status
  - Drive link
- Two-step submission confirmation:
  1. Student clicks **“Yes, I have submitted”**
  2. A final confirmation dialog appears
  3. After confirmation, status changes to **Submitted**
- Overall progress indicator, e.g. **“3 of 5 submitted”**.

### Admin View

- Create, edit, and delete assignments.
- Add a Drive link for external submission.
- Assign assignments to:
  - All students, or
  - Selected students
- For each assignment the admin created:
  - Every student’s status: **Submitted** or **Not Submitted**
  - Progress bar showing class completion rate
- Admins see only assignments they created.

### General

- Fully responsive on mobile and desktop.
- Data saved in `localStorage` and survives page refresh.
- Sensible empty, loading, and error states.

---

## Tech Stack

- **React.js**
- **Tailwind CSS**
- **Vite**
- **localStorage** for persistence
- **Context API** for auth and assignment data
- **React hooks**: `useState`, `useEffect`, custom hooks
- **Vitest + React Testing Library** for basic tests
- **ESLint + Prettier** for code quality

---

## Seeded Users

The app uses a mock login / role switcher with seeded users.

| Role | Name | Email |
|---|---|---|
| Admin | Prof. Ada Lovelace | `admin1@example.com` |
| Admin | Prof. Alan Turing | `admin2@example.com` |
| Student | Student One | `student1@example.com` |
| Student | Student Two | `student2@example.com` |
| Student | Student Three | `student3@example.com` |
| Student | Student Four | `student4@example.com` |
| Student | Student Five | `student5@example.com` |

> Update names/emails to match your implementation.

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
npm install
```

### Run Locally

```bash
npm run dev
```

Open the URL shown in the terminal, usually:

```bash
http://localhost:5173
```

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

### Run Tests

```bash
npm test
```

### Reset Local Data

The app seeds demo data on first load. To reset it, clear the following keys from browser `localStorage`:

```text
joineazy.users
joineazy.assignments
joineazy.submissions
joineazy.currentUserId
joineazy.theme
```

Or run this in the browser console:

```js
Object.keys(localStorage)
  .filter((key) => key.startsWith("joineazy."))
  .forEach((key) => localStorage.removeItem(key));
location.reload();
```

---

## How to Use

### As a Student

1. Open the app and select a student from the mock login / role switcher.
2. View assignments assigned to you.
3. Open the Drive link if you need to submit externally.
4. Click **“Yes, I have submitted”**.
5. Confirm in the final dialog.
6. The assignment status changes to **Submitted**.
7. Check the overall progress indicator, e.g. **“3 of 5 submitted”**.

### As an Admin

1. Open the app and select an admin from the mock login / role switcher.
2. Create a new assignment with title, description, due date, and Drive link.
3. Assign it to all students or selected students.
4. Edit or delete assignments you created.
5. View each assignment’s student status list and class completion progress bar.
6. Use search/filter/sort to find assignments.

---

## Folder Structure

```text
assignment-review-dashboard/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── LoginForm.jsx
│   │   │   └── RoleSwitcher.jsx
│   │   ├── common/
│   │   │   ├── Button.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Badge.jsx
│   │   │   ├── ProgressBar.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── LoadingState.jsx
│   │   │   └── ErrorState.jsx
│   │   ├── student/
│   │   │   ├── StudentDashboard.jsx
│   │   │   ├── StudentProgressSummary.jsx
│   │   │   ├── StudentAssignmentCard.jsx
│   │   │   └── SubmissionConfirmModal.jsx
│   │   └── admin/
│   │       ├── AdminDashboard.jsx
│   │       ├── AdminAssignmentFormModal.jsx
│   │       ├── AdminAssignmentCard.jsx
│   │       ├── StudentStatusList.jsx
│   │       └── ConfirmDeleteModal.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── DataContext.jsx
│   ├── data/
│   │   └── seedData.js
│   ├── hooks/
│   │   ├── useLocalStorage.js
│   │   └── useAssignments.js
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── StudentPage.jsx
│   │   └── AdminPage.jsx
│   ├── utils/
│   │   ├── storage.js
│   │   ├── date.js
│   │   └── progress.js
│   ├── tests/
│   │   ├── progress.test.js
│   │   └── submissionFlow.test.jsx
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .eslintrc.cjs
├── .prettierrc
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
└── README.md
```

> Adjust the folder structure above if your implementation differs.

---

## Component Architecture

```text
App
└── AppProviders
    ├── AuthProvider
    └── DataProvider
        ├── LoginPage / RoleSwitcher
        ├── StudentPage
        │   ├── StudentProgressSummary
        │   ├── AssignmentFilters
        │   ├── StudentAssignmentCard
        │   │   ├── StatusBadge
        │   │   ├── DueDate
        │   │   └── DriveLink
        │   └── SubmissionConfirmModal
        └── AdminPage
            ├── AdminAssignmentFormModal
            ├── AssignmentFilters
            ├── AdminAssignmentCard
            │   ├── ClassProgressBar
            │   └── StudentStatusList
            └── ConfirmDeleteModal
```

### Key Components

| Component | Responsibility |
|---|---|
| `AuthContext` | Current user, mock login/logout, role switching |
| `DataContext` | Users, assignments, submissions, CRUD actions |
| `useLocalStorage` | Read/write state to `localStorage` |
| `StudentDashboard` | Student assignment list and progress |
| `StudentAssignmentCard` | Assignment details and submission action |
| `SubmissionConfirmModal` | Two-step submission confirmation |
| `AdminDashboard` | Admin assignment management |
| `AdminAssignmentFormModal` | Create/edit assignment form |
| `StudentStatusList` | Per-student submitted/not submitted status |
| `ProgressBar` | Reusable completion progress bar |
| `EmptyState` | No assignments/users/matches state |
| `LoadingState` | Loading skeleton/spinner |
| `ErrorState` | Error fallback and retry/reset |

---

## Data Model

```ts
type Role = "student" | "admin";

type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type Assignment = {
  id: string;
  title: string;
  description: string;
  dueDate: string; // ISO date string
  driveLink: string;
  createdBy: string; // admin user id
  assignedTo: "all" | string[]; // "all" or student ids
  createdAt: string;
  updatedAt: string;
};

type Submission = {
  id: string;
  assignmentId: string;
  studentId: string;
  status: "submitted" | "not_submitted";
  submittedAt?: string;
};
```

### localStorage Keys

```text
joineazy.users
joineazy.assignments
joineazy.submissions
joineazy.currentUserId
joineazy.theme
```

The app seeds default data if these keys are missing or invalid.

---

## State Management

### AuthContext

- Stores `currentUser`.
- Provides `login(userId)`, `logout()`, and `switchRole(userId)`.
- Persists `currentUserId` in `localStorage`.

### DataContext

- Stores `users`, `assignments`, and `submissions`.
- Provides:
  - `createAssignment`
  - `updateAssignment`
  - `deleteAssignment`
  - `submitAssignment`
- Persists all changes to `localStorage`.

### Derived Selectors

- Student assignments: assignments where `assignedTo === "all"` or `assignedTo.includes(studentId)`.
- Admin assignments: assignments where `createdBy === currentUser.id`.
- Student progress: submitted count / total assigned assignments.
- Admin class progress: submitted students / total assigned students.

---

## Key Design Decisions

1. **No backend**
   - The assignment allows `localStorage` or a mock API.
   - `localStorage` keeps the app simple, deployable, and refresh-safe without server setup.

2. **Role-based data isolation**
   - Students only receive assignments assigned to them.
   - Admins only receive assignments they created.
   - This is enforced in selectors/context rather than only in the UI.

3. **Mock authentication**
   - A role switcher / login screen is used instead of real auth.
   - This matches the assignment requirement and makes demoing both roles easy.

4. **Two-step submission confirmation**
   - Prevents accidental submissions.
   - Uses a modal dialog with explicit confirm/cancel actions.

5. **Progress computed from submissions**
   - Progress is derived from the `submissions` collection instead of being stored separately.
   - This avoids inconsistent duplicated state.

6. **Assignment targeting**
   - `assignedTo` supports either `"all"` or an array of student IDs.
   - Makes “assign to all” and “assign to selected students” straightforward.

7. **Persistence layer**
   - Storage access is isolated in `utils/storage.js` and `useLocalStorage`.
   - Makes it easier to swap to a mock API later.

8. **Responsive design**
   - Mobile-first Tailwind classes.
   - Cards on mobile, wider layouts/tables on desktop where appropriate.

9. **Accessibility**
   - Semantic buttons and labels.
   - Keyboard-accessible modals.
   - Visible focus states.
   - ARIA attributes for dialogs and progress bars where appropriate.

10. **Error handling**
    - Invalid or corrupted `localStorage` data falls back to seed data.
    - UI shows an error state with a reset option.

### Trade-offs

- `localStorage` is per-browser and not shared across devices/users.
- Mock auth is not secure and is only for demonstration.
- No real-time updates or concurrency handling.
- Drive links are external and not validated beyond basic URL checks.

---

## Empty, Loading, and Error States

- **Loading:** Shows a loading skeleton/spinner while hydrating from `localStorage`.
- **Empty student view:** “No assignments assigned yet.”
- **Empty admin view:** “You haven’t created any assignments yet.”
- **Empty filter result:** “No assignments match your filters.”
- **Error state:** Shown if stored data cannot be parsed; includes a reset/retry action.
- **Form validation errors:** Required title, due date, valid Drive URL, and at least one student when assigning to selected students.

---

## Responsive Design

- **Mobile**
  - Single-column cards
  - Stacked form fields
  - Full-width modals/buttons
- **Tablet**
  - Two-column assignment grid where appropriate
- **Desktop**
  - Wider dashboard layout
  - Side-by-side progress/status views
  - Table-like status list for admin assignment details

---

## Accessibility

- Keyboard navigation for role switcher, buttons, modals, and forms.
- Modal focus management and Escape-to-close.
- Labels associated with form inputs.
- `aria-label` / `aria-labelledby` for dialogs and progress bars.
- Status badges include text, not color alone.
- Sufficient color contrast in light and dark modes.

---

## Bonus Features

The assignment lists the following as nice-to-have. Update this checklist to match what you actually implemented.

- [ ] Search assignments by title/description
- [ ] Filter by status
- [ ] Filter by due date / overdue
- [ ] Sorting by due date/title
- [ ] Overdue highlighting
- [ ] Dark mode
- [ ] Small animations/transitions
- [ ] Accessibility improvements
- [ ] Basic tests
- [ ] TypeScript

---

## Testing

Basic tests cover core logic such as:

- Student progress calculation
- Admin class completion calculation
- Assignment filtering
- Submission status update flow

Run tests with:

```bash
npm test
```

---

## Deployment

This app can be deployed to **Vercel** or **Netlify**.

### Vercel

1. Push the repository to GitHub.
2. Import the repo in Vercel.
3. Framework preset: **Vite**
4. Build command: `npm run build`
5. Output directory: `dist`

### Netlify

1. Push the repository to GitHub.
2. Import the repo in Netlify.
3. Build command: `npm run build`
4. Publish directory: `dist`

---

## Demo Video

A 3–5 minute walkthrough covering:

1. Student login / role switch
2. Student assignment list and progress
3. Two-step submission confirmation
4. Admin login / role switch
5. Creating and assigning an assignment
6. Viewing student statuses and class progress
7. Persistence after refresh

**Video link:** `<https://loom.com/your-demo-video-or-google-drive-link>`

---

## Submission Checklist

- [ ] Public GitHub repository with meaningful commit history
- [ ] Deployed on Vercel or Netlify
- [ ] Demo video link set to “anyone with the link”
- [ ] `FullName-Task1.pdf` contains GitHub, deployed, and demo video links
- [ ] README includes setup, folder structure, component architecture, and key design decisions
- [ ] App works on mobile and desktop
- [ ] Data survives page refresh via `localStorage`
- [ ] Empty, loading, and error states are implemented
- [ ] Submitted before the deadline: **Tuesday, 22nd December 2026, 10:00 AM**

---

## Future Improvements

- Replace `localStorage` with a mock API or real backend.
- Add real authentication and role-based access control.
- Add pagination and bulk assignment actions.
- Add email/notification reminders for due dates.
- Add richer submission metadata and file uploads.
- Add end-to-end tests with Playwright.
- Add i18n and more advanced accessibility audits.

---

## License

This project is created for the Joineazy Frontend Intern Assignment. Original work only.

---

## Acknowledgements

- Joineazy for the assignment brief
- React, Tailwind CSS, Vite, and the open-source community
