# ApplyTrack

ApplyTrack is a job application management system for organizing applications, tracking hiring progress, and keeping interview dates and notes in one place.

## Project overview

Job seekers often track applications across spreadsheets, email, and calendar reminders. ApplyTrack brings the application list, status updates, interview schedule, and progress statistics into one authenticated workspace.

**Intended users:** people actively applying for jobs who want a private, simple way to track their search.

## Features

- Register and log in with validated credentials.
- JWT authentication stored in an HttpOnly cookie; protected API and frontend routes.
- Create, view, update, and delete personal job applications.
- Track **Applied**, **Assessment**, **Interview**, **Selected**, and **Rejected** statuses.
- Store application dates, optional interview dates, and notes.
- Dashboard with total and status-based statistics, plus upcoming interview count and list.
- Search by company or role; filter by status; sort and paginate application results.
- Responsive interface with loading, error, success, and empty states.
- User-scoped application access: records are queried and changed only for their owner.

## Technology stack

| Area | Technologies |
| --- | --- |
| Database | MongoDB (configured for MongoDB Atlas), Mongoose |
| Backend | Node.js, Express 5, bcryptjs, JSON Web Tokens, cookie-parser, CORS, Helmet, Zod |
| Frontend | React 19, React Router, Axios, Recharts, Lucide React |
| Styling | Custom CSS |
| Development and tests | Vite, Vitest, Testing Library, Supertest, Node test runner, Oxlint, Nodemon |

## Architecture

```mermaid
flowchart LR
  Browser["React SPA<br/>localhost:5173"] <-->|"JSON API<br/>Axios with credentials<br/>HttpOnly JWT cookie"| API["Express API<br/>localhost:5000"]
  API <-->|"Mongoose"| DB[("MongoDB Atlas")]
```

The browser sends credentialed requests to the Express API. The API sets and verifies a signed JWT in an HttpOnly cookie, validates request data, and scopes application and dashboard queries to the authenticated user. Mongoose reads and writes data in MongoDB.

The development cookie uses `SameSite=Lax`; production cookies use `Secure` and `SameSite=None` and therefore require HTTPS. Configure the exact trusted frontend origin in `CLIENT_ORIGINS` for production.

## Project structure

```text
ApplyTrack/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/
│   │   │   ├── auth.js
│   │   │   ├── db.js
│   │   │   └── origins.js
│   │   ├── constants/applicationStatus.js
│   │   ├── controllers/
│   │   │   ├── applications.controller.js
│   │   │   ├── auth.controller.js
│   │   │   └── dashboard.controller.js
│   │   ├── middleware/
│   │   │   ├── authenticate.js
│   │   │   ├── errorHandler.js
│   │   │   ├── notFound.js
│   │   │   ├── restrictUntrustedOrigin.js
│   │   │   └── validate.js
│   │   ├── models/
│   │   │   ├── JobApplication.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── applications.routes.js
│   │   │   ├── auth.routes.js
│   │   │   ├── dashboard.routes.js
│   │   │   └── health.routes.js
│   │   ├── services/
│   │   │   ├── applications.service.js
│   │   │   ├── auth.service.js
│   │   │   └── dashboard.service.js
│   │   ├── utils/
│   │   │   ├── AppError.js
│   │   │   └── publicApplication.js
│   │   └── validators/
│   │       ├── application.validators.js
│   │       └── auth.validators.js
│   └── test/
│       ├── applications.test.js
│       ├── auth.test.js
│       └── backend.test.js
└── frontend/
    ├── .env.example
    ├── .gitignore
    ├── .oxlintrc.json
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── App.css
        ├── App.test.jsx
        ├── index.css
        ├── main.jsx
        ├── assets/hero.png          # Retained artwork; currently unused by the UI
        ├── components/
        │   ├── applications/
        │   │   ├── ApplicationDetailsDialog.jsx
        │   │   ├── ApplicationDialog.jsx
        │   │   ├── ApplicationTable.jsx
        │   │   └── DeleteApplicationDialog.jsx
        │   ├── auth/
        │   │   ├── AuthLayout.jsx
        │   │   └── FormField.jsx
        │   ├── layout/
        │   │   ├── AppShell.jsx
        │   │   └── Sidebar.jsx
        │   ├── routing/RouteGuards.jsx
        │   └── ui/
        │       ├── Dialog.jsx
        │       ├── EmptyState.jsx
        │       ├── InlineError.jsx
        │       ├── LoadingState.jsx
        │       ├── PageHeading.jsx
        │       ├── StatCard.jsx
        │       └── StatusBadge.jsx
        ├── constants/applicationStatus.js
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── AuthContextValue.js
        │   ├── ToastContext.jsx
        │   └── ToastContextValue.js
        ├── hooks/
        │   ├── useAuth.js
        │   ├── useDebouncedValue.js
        │   └── useToast.js
        ├── pages/
        │   ├── ApplicationsPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── LoginPage.jsx
        │   ├── NotFoundPage.jsx
        │   └── RegisterPage.jsx
        ├── services/
        │   ├── apiClient.js
        │   ├── apiClient.test.js
        │   ├── apiServices.test.js
        │   ├── applicationService.js
        │   ├── authService.js
        │   ├── authService.test.js
        │   └── dashboardService.js
        ├── test/setup.js
        └── utils/
            ├── apiError.js
            └── dates.js
```

## Installation and setup (Windows)

### Prerequisites

- Node.js 20 or later and npm.
- Git.
- A MongoDB Atlas cluster and network access configured for your development machine.

### Clone and install

Replace `<your-github-username>` with the account that will host the repository:

```powershell
git clone https://github.com/<your-github-username>/ApplyTrack-Job-Application-Management-System.git
Set-Location .\ApplyTrack-Job-Application-Management-System
npm --prefix backend ci
npm --prefix frontend ci
```

### Configure private environment variables

```powershell
Copy-Item .\backend\.env.example .\backend\.env
Copy-Item .\frontend\.env.example .\frontend\.env.local
notepad .\backend\.env
notepad .\frontend\.env.local
```

Set the backend values using your private Atlas connection details and a newly generated JWT secret. For example, generate a random secret locally with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Never commit `.env` or `.env.local`; the ignore rules exclude them. Keep `.env.example` files limited to variable names and placeholders.

### Environment variables

| Variable | Used by | Purpose / example |
| --- | --- | --- |
| `NODE_ENV` | Backend | Runtime mode; use `development` locally. |
| `PORT` | Backend | API port; defaults to `5000`. |
| `MONGODB_URI` | Backend | Private Atlas connection string, e.g. `mongodb+srv://<user>:<password>@<cluster>/<database>`. |
| `JWT_SECRET` | Backend | Private random secret of at least 32 bytes; generate a new value for each environment. |
| `CLIENT_ORIGINS` | Backend | Comma-separated allowed frontend origins; local example: `http://localhost:5173`. |
| `VITE_API_URL` | Frontend | API base URL; local example: `http://localhost:5000/api`. |

### Start the applications

Open two PowerShell terminals from the project root.

**Terminal 1 — backend**

```powershell
npm --prefix backend run dev
```

**Terminal 2 — frontend**

```powershell
npm --prefix frontend run dev
```

Open `http://localhost:5173` in your browser. The backend health endpoint is `http://localhost:5000/api/health`; it reports database availability and returns `503` if MongoDB is not connected.

## API documentation

All successful JSON responses use the shapes described below. Validation errors use HTTP `400`; missing/invalid authentication uses `401`; missing or non-owned applications return `404`; duplicate email registration returns `409`. Error responses have the shape `{ "error": "..." }` and may include a `details` array for validation errors. The API uses the `applytrack_token` HttpOnly cookie; clients must send credentials.

### Health and authentication

| Method and path | Auth | Request | Purpose / response |
| --- | --- | --- | --- |
| `GET /api/health` | No | — | Health and database state: `{ "status": "ok", "database": "connected" }`; `503` when unavailable. |
| `POST /api/auth/register` | No | `{ "name", "email", "password" }` | Creates an account, sets the auth cookie, returns `201` with `{ "user": { "id", "name", "email", "createdAt", "updatedAt" } }`. |
| `POST /api/auth/login` | No | `{ "email", "password" }` | Authenticates, sets the cookie, returns `200` with `{ "user": { "id", "name", "email", "createdAt", "updatedAt" } }`. |
| `POST /api/auth/logout` | No | — | Clears the auth cookie and returns a success message. |
| `GET /api/auth/me` | Yes | — | Returns `{ "user": { "id", "name", "email", "createdAt", "updatedAt" } }` or `401`. |

Passwords must be at least 8 characters and no more than 72 UTF-8 bytes. Registration names are 2–80 characters; emails are validated and normalized. Password hashes are not included in API responses.

### Job applications

All `/api/applications` endpoints require authentication and operate only on the current user's records.

| Method and path | Request | Purpose / response |
| --- | --- | --- |
| `POST /api/applications` | JSON: `companyName`, `jobRole`; optional `status`, `applicationDate`, `interviewDate`, `notes` | Creates an application; returns `201` with `{ "application": ... }`. Status defaults to `Applied`; interview date can be `null`. |
| `GET /api/applications` | Query: `search`, `status`, `page`, `limit`, `sortBy`, `sortOrder` | Lists matching applications and pagination metadata. `page` defaults to 1, `limit` to 10 (maximum 100), `sortBy` to `createdAt`, and `sortOrder` to `desc`. |
| `GET /api/applications/:id` | Application ID | Returns one owned application; invalid IDs return `400`, absent/non-owned IDs return `404`. |
| `PUT /api/applications/:id` | JSON with one or more application fields | Updates an owned application and returns `{ "application": ... }`. |
| `DELETE /api/applications/:id` | Application ID | Deletes an owned application; returns `204` on success. |

Valid statuses are `Applied`, `Assessment`, `Interview`, `Selected`, and `Rejected`. Search matches company name or job role. Sort fields are `companyName`, `jobRole`, `status`, `applicationDate`, `interviewDate`, `createdAt`, and `updatedAt`. Date values accept an ISO calendar date or an ISO datetime with an offset.

List response shape:

```json
{
  "applications": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0
  }
}
```

### Dashboard

Both dashboard endpoints require authentication.

| Method and path | Purpose / response |
| --- | --- |
| `GET /api/dashboard/stats` | Returns `totalApplications`, `statusCounts` (all five status keys), and `upcomingInterviews` (count). |
| `GET /api/dashboard/upcoming-interviews` | Returns up to five of the current user's future `Interview` applications, ordered by interview date, in `{ "applications": [...] }`. |

## Testing and verification

Run commands from the project root:

```powershell
npm --prefix backend test
npm --prefix backend audit
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix frontend audit
```

**Verified during Phase 5:** backend tests — 21 passed; frontend tests — 17 passed; frontend lint — passed with no warnings; frontend production build — passed; backend JavaScript syntax checks — 30 files passed; backend and frontend `npm audit` — 0 vulnerabilities each.

The backend tests stub model/database behavior, and frontend tests mock API services. They are automated tests, **not live MongoDB/Atlas integration tests**. A browser preview used an in-memory API mock for UI inspection; it is not evidence of live API or database operation. Live Atlas persistence, registration, login, and CRUD require configuring private backend environment variables and verifying locally.

## AI-Assisted Development Log

This log summarizes actual phase requests and work recorded in the development conversation. Prompt descriptions are paraphrases, not verbatim quotations. It is not an extension telemetry export; verify the VS Code extension name and capture your own conversation evidence before attributing these activities to a specific AI product in an assessment.

### 1. Architecture and backend foundation

- **Objective:** Inspect the existing workspace, propose an architecture, then implement only the approved backend foundation.
- **What you asked the assistant to do:** Review the initialized frontend/backend workspace, propose the structure and plan, and—after approval—set up the Express server, MongoDB connection, health check, and centralized errors without starting authentication.
- **AI assistance:** Inspected the existing project, outlined the architecture, and implemented the approved Phase 1 backend foundation and environment template.
- **Your review/verification:** You stated Phase 1 was completed and verified, then approved proceeding to authentication.
- **Outcome:** The project retained its existing Vite setup and gained a modular backend base.

### 2. Authentication and security

- **Objective:** Add cookie-based JWT authentication without exposing password hashes or secrets.
- **What you asked the assistant to do:** Implement registration, login, logout, current-user lookup, authentication middleware, validation, secure cookies, and credentialed CORS.
- **AI assistance:** Added the user model and auth services/controllers/routes, bcrypt password hashing, JWT cookie handling, protected-route middleware, validation, and tests.
- **Your review/verification:** You reviewed and approved Phase 2. The conversation does not establish a separate live Atlas verification.
- **Outcome:** Authentication endpoints and protected API access were added while keeping JWTs out of local storage.

### 3. Application APIs and dashboard services

- **Objective:** Implement user-owned job application management and dashboard statistics.
- **What you asked the assistant to do:** Add CRUD, validation, ownership checks, search, status filtering, sorting, pagination, and dashboard statistics using the existing MVC + Services structure.
- **AI assistance:** Added the application model, service/controller/routes and validators, plus dashboard aggregation and associated tests.
- **Your review/verification:** You reviewed and approved Phase 3. This record does not claim that live database tests were run.
- **Outcome:** The API supports the five application statuses and scopes application operations to the authenticated user.

### 4. React frontend and API integration

- **Objective:** Complete the existing Vite frontend without redesigning or unnecessarily changing backend behavior.
- **What you asked the assistant to do:** Integrate authentication, protected routes, dashboard charts/statistics, application CRUD, search/filter/sort/pagination, notifications, and responsive styling with the actual API contracts.
- **AI assistance:** Implemented the React pages/components, Axios services with credentialed requests, auth state, dashboard and applications views, and custom CSS.
- **Your review/verification:** The conversation records Phases 1–4 as complete before Phase 5. It does not provide independent real-Atlas evidence for frontend API flows.
- **Outcome:** The existing React app has login, registration, dashboard, and application management screens.

### 5. Integration debugging and quality improvements

- **Objective:** Address the upcoming-interview pagination gap and improve reliability without redesigning the UI.
- **What you asked the assistant to do:** Verify integration, fix lint warnings, test authentication and CRUD journeys, inspect stale requests, improve errors/loading/empty states, and clearly report any unverified MongoDB work.
- **AI assistance:** Added a dedicated upcoming-interviews endpoint, fixed async request freshness/deduplication behavior and responsive overflow, added focused tests, and ran the Phase 5 checks listed above.
- **Your review/verification:** The recorded automated tests, lint, build, and audits passed. Atlas credentials were unavailable in this workspace; live persistence and the full real-backend journey remain for you to verify after configuration.
- **Outcome:** Regression checks passed and the pagination gap was covered by a test. No live database success is claimed.

### Suggested interaction screenshots to capture from your VS Code history

- [ ] Phase 1 architecture proposal and approval.
- [ ] Authentication/security requirements and resulting review.
- [ ] CRUD/dashboard API requirements and approval.
- [ ] Frontend implementation request and review.
- [ ] Phase 5 test output and report showing the live-database limitation.

Capture genuine screens from your own conversation history. Remove or obscure secrets, email addresses, and private Atlas information before sharing.

## Screenshot checklist

- [ ] Login page.
- [ ] Registration page.
- [ ] Dashboard with real account data.
- [ ] Applications table with statuses.
- [ ] Add application dialog.
- [ ] Edit application dialog.
- [ ] Application details dialog.
- [ ] Mobile responsive view.

Two genuine frontend-only previews (login and registration) were captured during this phase from the running Vite frontend. The backend was unavailable, so those previews do not demonstrate successful authentication and are not end-to-end submission evidence. They are not stored in this repository. For final screenshots, configure and run the real backend and Atlas database, sign in with a test account, and capture the screens above without exposing personal data. Save approved screenshots under `docs/screenshots/` if you choose to add them to the repository.

## 2–3 minute demo script

1. **0:00–0:20 — Overview:** “ApplyTrack keeps job applications, statuses, notes, and interviews organized in one private workspace.”
2. **0:20–0:45 — Authentication:** Register or sign in with a demo account; mention that the API sets an HttpOnly cookie. Do not show credentials.
3. **0:45–1:10 — Dashboard:** Explain the total and status counts, status chart, recent applications, and upcoming interviews.
4. **1:10–1:45 — Manage applications:** Add an application, then show editing, status/date/notes updates, details, and deletion confirmation.
5. **1:45–2:10 — Find and track:** Search by company or role, filter by status, sort, paginate, and point out the interview date.
6. **2:10–2:40 — Architecture:** Summarize the React/Axios frontend, Express/Mongoose API, MongoDB storage, cookie-based JWT auth, and automated tests. State clearly if the demo uses a local Atlas connection.

## Future improvements

These are not current features: password reset and email verification, interview reminders/calendar integration, richer analytics, CI automation, and deployment.

## Final submission checklist

- [ ] Configure a private MongoDB Atlas URI and JWT secret locally.
- [ ] Start backend and frontend; verify health, registration/login, CRUD, dashboard, and ownership with a real test account.
- [ ] Publish to a public GitHub repository only after reviewing the repository contents and approving the destination.
- [x] Root README and ignore rules prepared.
- [ ] Capture clean screenshots from the real running application.
- [ ] Record or perform the short demo.
- [ ] Add authentic VS Code conversation screenshots and verify AI tool attribution.
- [ ] Confirm no secrets are staged or published.
- [ ] Run backend/frontend tests, frontend lint/build, and dependency audits before submission.
