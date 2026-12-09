# CampusFix

Smart Campus Issue Reporting and Maintenance Management System.

CampusFix enables students to report campus maintenance issues, administrators to triage/assign and manage teams/staff, and maintenance staff to resolve assigned work with tracked progress and updates. The application is built with a React + TypeScript frontend, an Express + TypeScript backend, and a MySQL database managed through Prisma.

> **Safety note:** Never commit or share secrets (e.g. `.env`, `DATABASE_URL`, `JWT_SECRET`, database passwords, user passwords/password hashes).

## 1. Project overview
CampusFix provides role-based workflows for:
- **Students:** USN-based registration/login, issue reporting, dashboard statistics, and complaint tracking.
- **Admins:** real-data dashboard/analytics, complaint management, team management, staff management, and assignment/status/comment workflows.
- **Staff:** scoped view of assigned complaints, progress updates/comments, and allowed status transitions.

The project emphasizes backend-enforced authorization/visibility, real API integration, and auditable issue history.

## 2. Problem statement
Campus maintenance requests are often reported informally and tracked inconsistently, causing delayed resolutions, unclear ownership, duplicate follow-ups, and poor visibility for students and administrators.

## 3. Main objectives
- Provide a simple, reliable channel for students to report and track campus issues.
- Enable admins to manage teams/staff and assign complaints to the correct maintenance personnel.
- Enable staff to view assigned work, update progress, and resolve issues efficiently.
- Maintain secure, role-based access and a transparent status/timeline history.
- Use real backend/database data for dashboards and workflows (no demo/fake UI data).

## 4. Features
### Student
- Register/login with **USN + password** (USN normalized/validated; duplicate USNs rejected).
- Session persistence, logout, and protected routes.
- Student dashboard with real complaint statistics and recent complaints (loading/empty/error states).
- Report complaints (category, description, location/building/room fields supported by form, optional image upload for allowed types).
- Rule-based smart complaint **category/priority suggestions** (reviewable, non-overriding; no external AI).
- Track complaints by tracking code (`CF-xxxx`) with status timeline/history, assignment info (where available), and public updates.
- Privacy: students cannot access other students’ private complaints and cannot see internal staff/admin notes.

### Admin
- Email/password login (admin provisioned securely; no public admin self-registration).
- Real-data dashboard/analytics (complaint counts, status/priority insights, recent issues, team/workload views as implemented).
- Complaint search/filter/details, history/timeline, assignment/reassignment, and status/priority/comment management (per existing permissions).
- **Team management:** view teams, create teams, duplicate prevention, loading/empty/error/success states, member/capacity visibility.
- **Staff management:** create/edit staff accounts, assign staff to real teams (actual team IDs), view team association, deactivate staff if supported.

### Staff
- Email/password login.
- Scoped dashboard showing only assigned/authorized complaints and team context.
- View issue details/history, add progress/public comments and internal notes where permitted, and update status through allowed transitions.
- Admin-only functions and unauthorized issue access are restricted.

### Platform/security
- JWT authentication (token revalidated against DB), bcrypt password hashing, Zod request validation.
- Role-based authorization (`STUDENT`, `STAFF`, `ADMIN`) and backend-enforced issue visibility/ownership.
- Upload validation (JPEG/PNG/WebP, size limit, randomized filenames).
- Centralized API error handling and rate limiting (as configured).
- Log-only notification stub (no email/SMS/push provider integration yet).

## 5. Technology stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, Lucide React
- **Backend:** Node.js, Express 5, TypeScript, Prisma ORM, Zod, JWT (`jsonwebtoken`), bcryptjs, Multer, Helmet, CORS, Morgan, express-rate-limit
- **Database:** MySQL 8.0+ (or compatible MariaDB), InnoDB, `utf8mb4`
- **Tooling:** `tsx`, Prisma CLI, `oxlint`, Vite build

## 6. System architecture
- **`frontend/`**: SPA (React/Vite) with protected routes and role-aware dashboards; communicates with backend REST API via `VITE_API_URL` (defaults to `http://localhost:4000/api`).
- **`backend/`**: REST API (`/api`) with route/controller/service layers, Prisma data access, middleware for auth/validation/uploads/errors/rate limits.
- **`backend/prisma/`**: schema, migrations, seed/config artifacts.
- **`database/`**: schema snapshot/reference materials.
- **`docs/`**: demo and ER documentation.
- **Auth model:** students sign in with USN; staff/admin sign in with email. Public registration creates **student** accounts only. Initial admin is created via a secure local CLI script.
- **Notifications:** in-process log-only stub (`backend/src/services/notificationService.ts`); persistent in-app notifications are not implemented.

## 7. Project folder structure
```text
campusfix/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── ...
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── lib/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── scripts/              # e.g. one-time admin provisioning CLI
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── validators/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── services/
│   ├── .env.example
│   └── package.json
├── database/
├── docs/
│   ├── DEMO_GUIDE.md
│   └── ER_DIAGRAM.md
└── README.md
```

## 8. Database setup
### Prerequisites
- Node.js **>= 20.19** (project engines) and npm
- MySQL **8.0.30+** (or compatible MariaDB) with InnoDB and `utf8mb4`

### Create database
```sql
CREATE DATABASE campusfix
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### Configure backend environment
1. Copy `backend/.env.example` to `backend/.env`.
2. Set required environment variable **names** (values must remain private), including:
   - `DATABASE_URL` (MySQL connection string)
   - `JWT_SECRET` (strong random secret, >= 32 chars)
   - `PORT`, `NODE_ENV`, `JWT_EXPIRES_IN`, `CLIENT_ORIGIN`
   - `UPLOAD_DIR`, `MAX_UPLOAD_MB`, `BCRYPT_ROUNDS`
   - `SEED_PASSWORD` (only needed if you intentionally run development seeding)

Example local `DATABASE_URL` format (replace placeholders locally, do not commit):  
`mysql://<user>:<password>@localhost:3306/campusfix`

> **Do not** commit `backend/.env` or share real credentials/connection strings.

## 9. Backend installation
```bash
cd backend
npm install
npm run db:generate
```

## 10. Frontend installation
```bash
cd frontend
npm install
```

Optional frontend env override:
```bash
# frontend/.env (optional)
VITE_API_URL=http://localhost:4000/api
```
If unset, the frontend falls back to `http://localhost:4000/api` (per existing client behavior/config).

## 11. Environment variable names (no secret values)
### Backend (`backend/.env.example`)
- `PORT`
- `NODE_ENV`
- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CLIENT_ORIGIN`
- `UPLOAD_DIR`
- `MAX_UPLOAD_MB`
- `BCRYPT_ROUNDS`
- `SEED_PASSWORD` *(development seed only; not required for normal runtime/provisioning flows)*
- **Firebase (optional):** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `FIREBASE_MAIL_COLLECTION`, `FIREBASE_REQUIRE_VERIFIED_EMAIL`
- **Email (optional):** `EMAIL_FROM`, `EMAIL_REPLY_TO`, `APP_URL`

### Frontend (`frontend/.env.example`)
- `VITE_API_URL`
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`

> Firebase web config values are public identifiers. Never put the Admin SDK service-account JSON or private key in the frontend.

## 12. Database migration instructions
From `backend/`:
```bash
npm run db:generate   # generate Prisma client
npm run db:deploy     # apply committed migrations (recommended for existing DBs)
```

For development migration authoring (may require shadow DB privileges):
```bash
npm run db:migrate
```

Other useful commands:
```bash
npm run db:studio
```

> **Important:** Do **not** run `npm run db:reset` / `prisma migrate reset` on a database with real project data. Do not run seed/truncate/drop operations unless explicitly intended and safe.

## 13. Backend startup
```bash
cd backend
npm run dev      # development (watch)
# or
npm start        # run once
```
Default API base URL: `http://localhost:4000/api`

## 14. Frontend startup
```bash
cd frontend
npm run dev
```
Vite dev server typically runs at `http://localhost:5173` (ensure backend `CLIENT_ORIGIN` matches).

## 15. API overview
Base URL: `http://localhost:4000/api`

**Response envelopes**
- Success: `{ "data": ..., "meta": ...? }` (`meta` for paginated/list responses where applicable)
- Error: `{ "error": { "code": "...", "message": "...", "details": ...? } }`

**Main endpoint groups** (see `backend/src/routes/*`)
- **Health:** `GET /api/health`
- **Auth:** `POST /api/auth/register` (student/USN), `POST /api/auth/login` (USN for students, legacy email for staff/admin), `POST /api/auth/firebase` (staff/admin portal; verifies a Firebase ID token server-side), `GET /api/auth/me`
- **Users (admin):** `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id`
- **Teams:** `GET /api/teams` (authenticated), `POST /api/teams` (admin)
- **Issues:** list/create/get/track/update/assign/comments/history/attachment endpoints (role/visibility enforced)
- **Dashboard:** `GET /api/dashboard` (authenticated, role-scoped aggregates)

**Authorization highlights**
- Students register publicly with USN; staff/admin accounts are admin-managed.
- Issue visibility and actions are enforced in backend services/controllers (e.g. inaccessible issues protected, admin-only assignment/team/user management, staff/admin update permissions, internal comments hidden from students).

## 16. Student registration and login
- **Registration:** `POST /api/auth/register` with `usn` and `password`, plus an optional `email` used only for complaint confirmation/status emails.
  - USN is trimmed and uppercased (normalized) and must be unique.
  - Password validation/confirmation rules are enforced by frontend and backend validation as implemented.
  - Successful registration creates a **STUDENT** account and signs in (token/session flow).
- **Login:** `POST /api/auth/login` with `identifier` and `password`.
  - The student portal sends the USN; the endpoint still accepts legacy staff/admin email sign-in for compatibility.
  - Firebase staff/admin portals use `POST /api/auth/firebase` instead.
- **Session:** frontend persists auth session and restores it; protected routes require authentication and role checks.

## 16.1 Firebase staff/admin authentication and email notifications
Staff and admin portals use Firebase Authentication (Google and email/password) while CampusFix still issues its own JWT and enforces database roles. See **[docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md)** for Firebase Console setup, required environment variables, the Trigger Email extension, account provisioning, and the full testing checklist.

## 17. Admin provisioning instructions
Initial admin account creation is handled by a **secure one-time local CLI** (no public API).

From `backend/`:
```bash
npm run admin:provision
```
Behavior (as implemented):
- Prompts owner/admin operator for credentials locally (password input masked on TTY where supported).
- Validates input, hashes password with existing bcrypt flow, creates an `ADMIN` user.
- **Refuses** if any admin account already exists (and prevents conflicting reuse as applicable).
- Does **not** expose secrets and does **not** reset/modify unrelated DB data.

> Do not hardcode credentials, commit secrets, or share provisioned passwords.
>
> If Firebase staff/admin login is enabled, run
> `npm run firebase:invite -- <admin-email>` after provisioning so the account
> also gets a Firebase identity and a secure password-setup email. See
> `docs/FIREBASE_SETUP.md`.

## 18. Team Management
- Admins can view teams, see member/capacity/status info, and create teams from the Admin Dashboard (Teams section) using the backend API.
- Team creation includes validation and duplicate prevention (name/short name checks) with clear success/error/loading states.
- Staff account create/edit forms fetch teams from the real backend API and submit the selected team’s **actual database ID**.
- Backend validates team existence/activity for staff assignment and restricts team creation/user-team management to admin-authorized flows.
- Required maintenance teams (e.g. **Electrician**, **Plumber**, **Technical Staff**) can be ensured in the database without duplicates by checking existing records first.

## 19. Staff workflow
1. Staff logs in with email/password.
2. Staff dashboard loads scoped/assigned complaints (backend-enforced visibility) and team context.
3. Staff opens complaint details/history, adds progress updates/comments, and changes status through allowed transitions (e.g. Open → In Progress → Resolved / reopen per rules).
4. Student can track public progress via tracking code; internal notes remain restricted.

## 20. Testing instructions
### Automated checks
Frontend:
```bash
cd frontend
npm run build
npm run lint
```

Backend:
```bash
cd backend
npm run build
```

### Manual/API verification (safe examples)
- Health: `GET /api/health`
- Protected endpoint without token (expect 401), invalid token behavior, and role restrictions (admin-only routes).
- Team/staff/issue flows require authenticated users with appropriate roles.

### End-to-end demo flow (requires valid credentials/accounts)
1. **Student:** register/login → report issue → receive tracking code.
2. **Admin:** login → view complaint → assign correct team/staff.
3. **Staff:** login → view assigned complaint → set In Progress → add update → resolve.
4. **Student:** track issue → verify timeline/status/resolution.

> If credentials or browser access are unavailable, mark authenticated/UI E2E tests as **BLOCKED** and follow `docs/DEMO_GUIDE.md` for a manual runbook.

## 21. Current limitations
- **Authenticated UI/E2E/browser-responsive verification** may be blocked without valid credentials and manual testing.
- **Persistent in-app notifications** are not implemented (log-only stub); would require approved schema/API/UI work.
- Some advanced analytics/aggregation capabilities may be limited by current API/data design.
- Local file uploads are suitable for development; production should use secure/private object storage and hardened access controls.
- Pre-existing frontend lint warnings and bundle-size warning may remain (build/lint currently pass with 0 lint errors).
- Documentation and operational hardening can be improved further; avoid schema/migration changes without explicit approval.

## Additional documentation
- `docs/DEMO_GUIDE.md` — hackathon presentation/demo script and Q&A
- `docs/ER_DIAGRAM.md` — Mermaid ER diagram of current schema (documentation-only)