# Joineazy — Assignment & Review Dashboard

A modern, responsive assignment management platform designed to connect professors (admins) and students through a single dashboard.

Joineazy allows professors to create and manage assignments, distribute coursework, monitor student submissions, and send reminders. Students can track deadlines, access learning resources, submit assignments, and monitor their academic progress.

**Built as part of the Joineazy Frontend Intern Assignment — Task 1.**

---

## Live Links

| Resource | Link |
|---|---|
| Live Application | https://joineazy-assignment-dashboard-six.vercel.app/login |
| GitHub Repository | https://github.com/itzsonu/joineazy-assignment-dashboard |
| Demo Video | Pending recording |
| Submission PDF | Pending final submission |

---

## Key Features

### 1. Role-Based Authentication

Joineazy provides two separate portals:

- Student Portal
- Faculty Admin Portal

Features include:

- Mock authentication using seeded accounts.
- Searchable account selection.
- Role-based redirects.
- Protected routes.
- Remember Me functionality.
- Simulated University SSO.
- Separate student and admin experiences.

**Note:** This is a frontend demonstration. Authentication is simulated and does not use a production backend or real password verification.

### 2. Student Dashboard

Students can access an overview of their academic assignments.

Features:

- Overall assignment completion progress.
- Submitted, Pending and Overdue statistics.
- Upcoming assignment reminders.
- Recently completed assignments.
- Assignment search and filtering.
- Due-date sorting.
- Assignment status indicators.
- Responsive layout.

### 3. Assignment Details and Submission

Students can:

- View assignment descriptions and instructions.
- Check assignment deadlines.
- Access Google Drive and Google Docs resources.
- Review assignment rubrics.
- Track submission status.

**Two-step submission confirmation:**

1. Student confirms that the assignment has been submitted.
2. Student completes the final confirmation.
3. The system records the submission timestamp and generates a receipt.

Students can also view and print their submission receipts.

### 4. Admin Dashboard

Faculty administrators can manage their assignments and monitor class progress.

Features:

- Total assignments created.
- Class completion percentage.
- Assigned student statistics.
- Overdue submission tracking.
- Assignment progress visualisations.
- Student follow-up reminders.

### 5. Assignment Management (CRUD)

Administrators can:

- Create assignments.
- Edit existing assignments.
- Delete assignments.
- Assign work to all students.
- Assign work to selected students.
- Add multiple Google Drive resource links.
- Filter and sort assignments.
- Monitor assignment-level progress.

Each administrator can access only the assignments they created.

### 6. Student Submission Monitoring

Administrators can monitor individual student submissions.

The monitoring interface provides:

- Student names.
- Submission status.
- Submission timestamps.
- Submission receipts.
- Pending and overdue indicators.
- Individual reminders.
- Reminders to all overdue students.
- Cohort-wide reminders.
- CSV export of submission data.

### 7. Notification System

The application includes a persistent admin-to-student notification system.

Features:

- Admins can send reminders to students.
- Students receive notifications in their dashboard.
- Unread notification counter.
- Mark individual notifications as read.
- Mark all notifications as read.
- Notifications link directly to relevant assignments.
- Notification data persists across browser refreshes.

### 8. Dark Mode

Joineazy supports both Light and Dark themes.

- Theme preference persistence.
- Accessible theme toggle.
- Consistent styling across portals.
- Theme synchronisation across browser tabs.
- Print-friendly submission receipts.

### 9. Responsive Design

The interface is designed for:

- Desktop computers.
- Laptops.
- Tablets.
- Mobile devices.

Admin navigation adapts to different screen sizes, while assignment tables switch to mobile-friendly card layouts.

### 10. Accessibility and User Experience

Additional improvements include:

- Keyboard navigation.
- Accessible modal dialogs.
- Focus management.
- Skip-to-main-content links.
- ARIA labels and semantic elements.
- Visible keyboard focus indicators.
- Reduced-motion support.
- Empty states and error handling.
- Confirmation dialogs for destructive actions.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend UI development |
| Vite 6 | Development server and build tool |
| React Router 7 | Client-side routing |
| Tailwind CSS 4 | Styling and responsive layouts |
| Lucide React | Icons |
| JavaScript (ES6+) | Application logic |
| Context API | Global state management |
| Browser localStorage | Persistent application data |
| Browser sessionStorage | Temporary authentication sessions |
| Node.js Test Runner | Automated testing |
| ESLint | Code quality and linting |
| Vercel | Application deployment |
| Git & GitHub | Version control |

**Backend:** Not required. The application uses mock authentication and browser-based persistence.

---

## Application Architecture

The project follows a component-based architecture.

| Directory | Responsibility |
|---|---|
| `src/assets/` | Icons and illustrations |
| `src/components/` | Reusable UI components |
| `src/context/` | Global state providers |
| `src/data/` | Seeded users and assignments |
| `src/hooks/` | Custom React hooks |
| `src/layouts/` | Student and admin layouts |
| `src/pages/` | Application pages |
| `src/services/` | Authentication and storage services |
| `src/utils/` | Helper functions and business logic |
| `tests/` | Automated tests |

### State Management

React Context API is used to manage shared application state.

The application includes providers for:

- Authentication
- Assignments
- Notifications
- Theme
- Toast messages

Custom hooks provide convenient access to these contexts.

### Data Persistence

Application data is stored in browser storage.

The application uses:

- `localStorage` for persistent assignments, submissions, notifications and theme preferences.
- `sessionStorage` for authentication sessions when Remember Me is disabled.

This makes the application usable without a backend or external database.

---

## Demo Accounts

The application contains seeded demo accounts for testing both portals.

### Admin Accounts

| ID | Name | Email |
|---|---|---|
| AD-01 | Dr. Ananya Rao | ananya.rao@joineazy.edu |
| AD-02 | Prof. David Miller | david.miller@joineazy.edu |

### Student Accounts

| ID | Name | Email |
|---|---|---|
| ST-2026-01 | Aarav Sharma | aarav.sharma@joineazy.edu |
| ST-2026-02 | Maya Patel | maya.patel@joineazy.edu |
| ST-2026-03 | Liam O'Connor | liam.oconnor@joineazy.edu |
| ST-2026-04 | Sofia Martinez | sofia.martinez@joineazy.edu |
| ST-2026-05 | Noah Kim | noah.kim@joineazy.edu |

**Demo Login Instructions:**

1. Open the application.
2. Select the Student or Faculty Admin portal.
3. Select an account from the account selector.
4. Enter any non-empty password.
5. Click Sign In.

> These are demonstration accounts. The application does not implement production authentication.

---

## Google Drive Resources

Assignments support external learning resources through Google Drive and Google Docs links.

The seeded assignments include resources such as:

| Course | Resource |
|---|---|
| SE-310 | OpenAPI Review Rubric |
| CS-405 | B-Tree Benchmark Guide |
| CS-405 | Workload Trace |
| CS-401 | Raft Lab Specification |
| CS-401 | Starter Benchmarks |
| SE-302 | Architecture Template |
| CS-412 | GNN Paper |

Administrators can also add or update resource links while creating or editing assignments.

External resources open in a separate browser tab.

---

## Installation and Setup

### Prerequisites

Install the following:

- Node.js 18 or above
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/itzsonu/joineazy-assignment-dashboard.git
```

### 2. Navigate to the Project

```bash
cd joineazy-assignment-dashboard
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

### 5. Open the Application

Visit:

```text
http://localhost:5173/
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Creates the production build |
| `npm run preview` | Previews the production build |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs automated tests |

---

## Testing

The project includes an automated test suite using Node.js built-in testing utilities.

Run the tests:

```bash
npm test
```

Run linting:

```bash
npm run lint
```

Create a production build:

```bash
npm run build
```

The test suite covers areas including:

- Authentication and session persistence.
- Student and admin data isolation.
- Assignment creation, editing and deletion.
- Submission persistence.
- CSV export safety.
- Google Drive URL validation.
- Theme and accessibility checks.
- Notification persistence.

---

## Deployment

The application is deployed using Vercel.

**Live Application:**

https://joineazy-assignment-dashboard-six.vercel.app/login

The project uses Vite for production builds.

The `vercel.json` configuration includes an SPA rewrite so client-side routes can be served correctly.

---

## Design Approach

The interface follows an **Editorial Academic Clarity** design direction.

The design focuses on:

- Clean and minimal layouts.
- Clear separation between student and admin portals.
- Consistent typography.
- Readable assignment information.
- Meaningful progress indicators.
- Responsive navigation.
- Accessible interactions.
- Light and Dark themes.

The visual system uses warm ivory, forest green and terracotta accents in Light Mode, with a complementary dark palette.

---

## Project Limitations

This project is a frontend assignment demonstration.

The following functionality is simulated or browser-based:

- Authentication does not use a real backend.
- User and assignment data are seeded locally.
- Data persistence is limited to the browser.
- There is no central database or multi-user server synchronisation.
- Google Drive resources are external links; the application does not upload files to Google Drive.
- Notifications are stored locally and are not delivered through email or push services.

Clearing the browser's application storage or using another browser may result in different demo data.

---

## Future Improvements

Potential improvements include:

- Backend integration using Node.js and Express.
- Database integration using MongoDB or PostgreSQL.
- Secure authentication and role-based authorisation.
- Real-time notifications.
- File upload integration.
- Email reminders.
- Cloud-based data persistence.
- Automated deployment and CI/CD pipeline.

---

## Author

**Sonu**

Frontend development project created for the Joineazy Frontend Intern Assignment.

---

## License

This project was developed as an internship assignment demonstration. Please contact the repository owner before reusing or redistributing the project.
