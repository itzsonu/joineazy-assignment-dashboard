# Joineazy — Student, Group & Assignment Management Platform

A modern, responsive academic management platform that connects **Professors and Students** through course management, assignment distribution, group collaboration and submission tracking.

Built using **React 19, Vite 6, Tailwind CSS v4 and React Router 7**.

Joineazy provides role-based dashboards and complete assignment workflows, including individual submissions, group acknowledgements, course enrolment management and real-time submission progress tracking.

> Developed as part of the Joineazy Frontend Intern Assignment — Round 2.

---

## Project Links

| Resource | Link |
|---|---|
| GitHub Repository | https://github.com/itzsonu/joineazy-assignment-dashboard |
| Live Application | https://joineazy-assignment-dashboard-six.vercel.app/login |
| Demo Video | Add recorded demo video URL |
| Submission PDF | `Mritunjai-Round2.pdf` |

---

## Table of Contents

1. Project Overview
2. Key Features
3. User Roles and Workflows
4. Assignment and Submission Management
5. Group Collaboration
6. Technology Stack
7. Application Architecture
8. Project Structure
9. Installation and Setup
10. Environment and Configuration
11. Demo Credentials
12. Data Management and Persistence
13. Assignment Targeting Logic
14. Testing and Quality Checks
15. Deployment
16. Design Decisions and Technical Highlights
17. Screenshots and Demo
18. Limitations and Future Improvements

---

## 1. Project Overview

Managing academic assignments across multiple courses can become difficult for both professors and students.

Professors need to distribute coursework, manage deadlines, identify pending submissions and monitor student progress. Students need a centralised platform to access assignments, understand deadlines, collaborate with classmates and acknowledge their submissions.

Joineazy addresses these requirements through two dedicated portals.

**Professor Portal**
- Create and manage courses.
- Publish and edit assignments.
- Assign work to all students or selected students.
- Create individual or group assignments.
- Manage course enrolments and student groups.
- Monitor submission progress.

**Student Portal**
- View enrolled courses and assignments.
- Access assignment resources and deadlines.
- Create or join course-specific groups.
- Acknowledge individual submissions.
- View shared group submission acknowledgements.
- Track submission status.

The application currently uses browser-based persistence and simulated authentication, allowing the complete demonstration without a separately hosted backend.

---

## 2. Key Features

### Authentication and Role-Based Access

- Student and Professor registration.
- Login with form validation and error handling.
- Role-based routing and protected pages.
- Simulated JWT-style session token.
- Remember Me functionality.
- Session expiration handling.
- Logout and session cleanup.
- Demo account selection.
- Demo password displayed on the login page.

### Professor Dashboard

- Course overview with clickable course cards.
- Create and manage courses.
- Assignment statistics and progress indicators.
- Submission overview and pending counts.
- Course-specific assignment management.
- Student enrolment management.
- Assignment monitoring and drill-down views.

### Assignment Management

Professors can create and edit assignments with:

- Assignment title.
- Description.
- Deadline date and time.
- OneDrive or SharePoint resource URL.
- Google Drive resource compatibility.
- Individual or Group submission type.
- All Students or Selected Students targeting.

Assignment targeting is maintained explicitly so that selecting individual students does not accidentally expose an assignment to the entire course.

### Student Dashboard

- Enrolled course overview.
- Course-specific assignment lists.
- Upcoming deadlines.
- Pending, submitted and overdue statuses.
- Assignment resource links.
- Individual and group submission acknowledgements.
- Submission receipts.
- Empty states and notification indicators.

### UI and Accessibility

- Responsive desktop, tablet and mobile layouts.
- Light and dark themes.
- Reusable interface components.
- Accessible form controls and keyboard interactions.
- Focus management for dialogs.
- Reduced-motion support.
- Loading, empty and error states.
- Toast notifications and confirmation dialogs.

---

## 3. User Roles and Workflows

### Professor

Professors can:

1. Log in to the Professor Portal.
2. View courses they own.
3. Create a new course.
4. Open a course and manage its assignments.
5. Create an Individual or Group assignment.
6. Select all enrolled students or specific students.
7. Add and remove students from courses.
8. Manage submission progress.
9. Inspect submitted and pending students or groups.

Professor access is restricted by course ownership.

### Student

Students can:

1. Register or log in.
2. View their enrolled courses.
3. Open course assignments.
4. Review deadlines and resource links.
5. Create or join a group when group work is required.
6. Acknowledge an individual assignment.
7. View the shared acknowledgement for a group assignment.

Students can only access courses in which they are enrolled.

---

## 4. Assignment and Submission Management

Joineazy supports two submission types.

### Individual Assignments

The student uses the **Yes, I have submitted** action.

The application:
1. Displays a confirmation step.
2. Records the acknowledgement.
3. Saves the submission timestamp.
4. Determines whether the submission is late.
5. Displays the updated status.
6. Provides a submission receipt.

Individual submissions use the following storage key format:

`{assignmentId}::{studentId}`

### Group Assignments

Group assignments use a shared acknowledgement.

- Only the group leader can acknowledge submission.
- Other group members cannot submit duplicate acknowledgements.
- All members can see the same acknowledgement.
- Submission time and late status are shared.

The acknowledgement is displayed as:

`Acknowledged by [Leader Name] on [date and time]`

Group submissions use:

`{assignmentId}::group::{groupId}`

### Assignment Monitoring

Professors can monitor:

- Submitted students.
- Pending students.
- Overdue submissions.
- Group acknowledgement status.
- Submission progress.
- Individual student and group-level details.

Student participation counts and group submission units are maintained separately to avoid incorrect totals.

---

## 5. Group Collaboration

Groups are course-specific.

Students can:
- Create a group.
- Become the group leader automatically when creating it.
- Join an existing group in the same course.
- View group members and leadership information.

### Group Rules

- A student can belong to one group per course.
- Groups are isolated by course.
- Only the leader can acknowledge a group assignment.
- Students without a group receive instructions to create or join one.

### Leadership Transfer

When a professor removes a student from a course:

- The student is removed from the course groups.
- If the student was not the leader, existing leadership remains unchanged.
- If the leader is removed, leadership transfers to the first remaining member.
- If no members remain, the empty group is deleted.
- Historical submission records are preserved.

This ensures that a removed student cannot continue acknowledging future group assignments.

---

## 6. Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19 |
| Build Tool | Vite 6 |
| Language | JavaScript, JSX |
| Routing | React Router 7 |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| State Management | React Context API |
| Persistence | localStorage, sessionStorage |
| Authentication | Simulated JWT-style sessions |
| Testing | Node.js Test Runner |
| Assertions | Node.js assert |
| Code Quality | ESLint |
| Deployment | Vercel |
| Version Control | Git and GitHub |

No external database or backend server is required for the current demonstration.

---

## 7. Application Architecture

The application follows a component-based architecture with separate contexts, services, hooks and utility modules.

### Architecture Diagram

```mermaid
flowchart TD
    A[React Application] --> B[Error Boundary]
    B --> C[React Router]
    C --> D[Context Providers]

    D --> E[Authentication]
    D --> F[Assignment Context]
    D --> G[Course Context]
    D --> H[Group Context]
    D --> I[Notification and Toast]

    E --> J[Professor Portal]
    E --> K[Student Portal]

    J --> L[Course Management]
    J --> M[Assignment Management]
    J --> N[Submission Monitoring]

    K --> O[Course Dashboard]
    K --> P[Assignment Management]
    K --> Q[Group Collaboration]
    K --> R[Submission Acknowledgement]

    F --> S[Assignment Service]
    G --> T[Course Service]
    H --> U[Group Service]

    S --> V[Browser Storage]
    T --> V
    U --> V
```

### Architectural Approach

- React Context API manages shared application state.
- Services isolate persistence and business logic.
- Utility functions handle assignment resolution, deadlines and monitoring calculations.
- Reusable components maintain UI consistency.
- Protected routes enforce role-based access.
- Browser storage maintains data between sessions.

---

## 8. Project Structure

```text
joineazy-assignment-dashboard/
│
├── README.md
├── .gitignore
│
└── frontend/
    ├── public/
    │   └── favicon.svg
    │
    ├── src/
    │   ├── assets/
    │   │
    │   ├── components/
    │   │   ├── admin/
    │   │   ├── common/
    │   │   └── student/
    │   │
    │   ├── context/
    │   │   ├── AuthContext.jsx
    │   │   ├── AssignmentContext.jsx
    │   │   ├── CourseContext.jsx
    │   │   └── GroupContext.jsx
    │   │
    │   ├── data/
    │   │   ├── assignments.js
    │   │   ├── groups.js
    │   │   └── users.js
    │   │
    │   ├── hooks/
    │   │
    │   ├── layouts/
    │   │
    │   ├── pages/
    │   │   ├── admin/
    │   │   ├── auth/
    │   │   └── student/
    │   │
    │   ├── services/
    │   │
    │   ├── utils/
    │   │
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    │
    ├── tests/
    │   └── joineazy.test.mjs
    │
    ├── index.html
    ├── package.json
    ├── eslint.config.js
    ├── vite.config.js
    └── vercel.json
```

---

## 9. Installation and Setup

### Prerequisites

- Node.js (LTS recommended).
- npm.
- Git.

### Clone the Repository

```bash
git clone https://github.com/itzsonu/joineazy-assignment-dashboard.git
```

### Navigate to the Frontend

```bash
cd joineazy-assignment-dashboard/frontend
```

### Install Dependencies

```bash
npm install
```

### Start the Development Server

```bash
npm run dev
```

Open the local application:

`http://localhost:5173`

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Generate the production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Execute automated tests |

---

## 10. Environment and Configuration

The current application does not require external API keys or environment variables for its demonstration workflows.

Application data is stored in browser storage.

The frontend deployment configuration is located in:

`frontend/vercel.json`

---

## 11. Demo Credentials

The application includes seeded Professor and Student accounts.

**Demo password for all seeded accounts:**

`joineazy-demo`

### Professor Accounts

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

Use the demo credentials to explore both portals.

New users can also register through the registration page.

---

## 12. Data Management and Persistence

Joineazy uses browser storage to simulate backend persistence.

| Storage Key | Purpose |
|---|---|
| `joineazy_users_v1` | Registered users |
| `joineazy_auth_session_v1` | Authentication session |
| `joineazy_courses_v1` | Courses and enrolments |
| `joineazy_groups_v1` | Groups, leaders and members |
| `joineazy_assignments_v1` | Assignment information |
| `joineazy_submissions_v1` | Individual and group acknowledgements |
| `joineazy_notifications_v1` | Notifications |
| `joineazy_theme_v1` | Selected theme |
| `joineazy_seed_version_v1` | Seed migration version |

### Seed Data

The application includes predefined courses, users and assignments for demonstration.

The CS-401 course includes a seeded group:

- **Group:** Team Raft Pioneers
- **Course:** CS-401 — Distributed Systems
- **Leader:** Aarav Sharma
- **Member:** Maya Patel
- **Group Assignment:** CS-401-GRP — Raft Cluster Replication Walkthrough (Group)

The group assignment demonstrates group submission workflows and shared acknowledgement status.

Its OneDrive walkthrough resource is currently a clearly labelled placeholder. A genuine shared OneDrive URL must be configured before treating it as a working external resource.

### Data Migration

Versioned seed migration supports existing browser data.

The migration logic aims to:
- Preserve existing assignments.
- Avoid duplicate seed records.
- Maintain existing group submissions.
- Preserve custom course data.
- Safely normalise older assignment records.

For testing a fresh installation, use a clean browser profile or the application's demo-data reset functionality.

---

## 13. Assignment Targeting Logic

Assignments support two explicit targeting modes.

### All Students

`assignmentTarget: 'all'`

- The assignment is available to all currently enrolled students.
- Newly enrolled students automatically receive access.
- Students removed from the course lose access.

### Selected Students

`assignmentTarget: 'selected'`

- Only explicitly selected, currently enrolled students can access the assignment.
- Newly enrolled students are not automatically added.
- Students removed from the course are excluded.
- The professor interface displays the selected-student count.

This separation prevents accidental assignment visibility and keeps course enrolment changes consistent with assignment targeting.

---

## 14. Testing and Quality Checks

Automated tests are implemented using Node.js's built-in test runner.

Run the checks from the frontend directory:

```bash
npm test
npm run lint
npm run build
```

### Latest Reported Results

| Check | Result |
|---|---|
| Automated tests | 52/52 passed |
| Test suites | 14 |
| ESLint | 0 errors, 0 warnings |
| Production build | Passed |

Regression tests cover:
- Selected-student assignment visibility.
- Automatic assignment access for newly enrolled students.
- Legacy assignment migration.
- Group leadership transfer.
- Group membership removal.
- Group acknowledgement permissions.
- Submission history preservation.

These are the latest reported automated results; browser verification should be performed separately.

---

## 15. Deployment

The application is deployed using Vercel.

### Vercel Configuration

| Setting | Value |
|---|---|
| Framework | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

The SPA rewrite is configured in:

`frontend/vercel.json`

This allows direct navigation to React Router routes without server-side 404 errors.

### Live Application

https://joineazy-assignment-dashboard-six.vercel.app/login

Verify the latest deployment after pushing the final changes.

---

## 16. Design Decisions and Technical Highlights

### Component Reusability

Reusable components are used for:
- Course cards.
- Assignment forms.
- Submission monitoring.
- Status badges.
- Submission type indicators.
- Modal dialogs.
- Resource link displays.
- Empty states.

### Separation of Concerns

Business logic is separated from UI components through:
- Context providers.
- Service modules.
- Utility functions.
- Custom hooks.

This improves maintainability and makes business logic easier to test.

### Deadline Handling

Assignment status and late-submission calculations use exact date-time comparisons rather than relying only on calendar-day differences.

### Resource Compatibility

The application supports recognised OneDrive, SharePoint and Google Drive URL formats.

Invalid or missing resource links are not presented as valid external resources.

### Authentication Trade-Off

The application uses simulated client-side authentication and browser storage for demonstration purposes.

It is not intended to provide production-grade authentication or server-side security.

A production deployment would require a secure backend, password hashing on the server, access control and persistent database storage.

---

## 17. Screenshots and Demo

Screenshots should be added after capturing the final verified application.

Recommended screenshots:

| Screenshot | What it demonstrates |
|---|---|
| Login Page | Authentication and demo credentials |
| Professor Dashboard | Course overview and analytics |
| Professor Assignment Form | Assignment creation and targeting |
| Submission Monitoring | Submitted and pending status |
| Student Dashboard | Enrolled courses and assignment overview |
| Group Management | Group creation and membership |
| Group Acknowledgement | Shared submission status |

Suggested repository location:

```text
screenshots/
├── login.png
├── professor-dashboard.png
├── assignment-management.png
├── submission-monitoring.png
├── student-dashboard.png
└── group-submission.png
```

### Demo Video

Add the final 3–5 minute demo video URL here after recording.

The demonstration should cover:
1. Professor login and dashboard.
2. Creating an assignment.
3. Student login and assignment visibility.
4. Group creation or selection.
5. Group leader acknowledgement.
6. Professor submission monitoring.

---

## 18. Limitations and Future Improvements

### Current Limitations

- No separately hosted backend.
- Browser-based local persistence.
- Simulated authentication.
- No real-time multi-user server synchronisation.
- A genuine shared OneDrive resource still needs to be configured for the seeded group assignment.

### Future Improvements

- Backend integration using Node.js and Express.
- PostgreSQL or MongoDB database.
- Secure authentication using server-managed sessions or JWT.
- Cloud file storage integration.
- Email and push notifications.
- Real-time submission updates.
- Advanced analytics for professors.
- Automated deployment pipeline.
- Role-based permissions enforced on the server.

---

## Author

**Joineazy — Assignment & Review Dashboard**

Built with React, Vite and Tailwind CSS.

**Repository:** https://github.com/itzsonu/joineazy-assignment-dashboard

