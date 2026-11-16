# CampusFix — Hackathon Demo Guide

## 1. Project introduction
**CampusFix** is a smart campus issue reporting and maintenance management system for students, administrators, and maintenance staff. It provides a structured workflow to report campus problems, assign them to the right maintenance team/staff, track progress, and resolve issues transparently.

## 2. Problem being solved
Campus maintenance issues (electrical faults, plumbing leaks, broken furniture, cleanliness, IT/network problems, etc.) are often reported informally, hard to track, and slow to resolve due to unclear ownership and poor visibility. This leads to delays, duplicate follow-ups, and limited accountability.

## 3. Proposed solution
CampusFix centralizes issue reporting and resolution with:
- **Student portal** for USN-based registration/login, complaint submission, and real-time tracking.
- **Admin portal** for monitoring complaints, managing teams/staff, assigning work, and reviewing analytics/history.
- **Staff portal** for viewing assigned complaints, updating progress/status, and communicating updates.
- **Role-based access control** and backend-enforced visibility to protect data and workflows.
- **Rule-based smart suggestions** (category/priority assistance) to speed up and standardize reporting.

## 4. How CampusFix works (high level)
1. Student registers/logs in with **USN + password** and reports an issue (category, description, location/building/room as supported, optional image).
2. Backend validates input, stores the complaint in MySQL (via Prisma), generates a tracking code (e.g. `CF-xxxx`), and records issue history/events.
3. Admin reviews complaints, selects the appropriate maintenance team (e.g. Electrician/Plumber/Technical Staff), and assigns the issue to staff.
4. Assigned staff views the complaint in their scoped queue, updates status/progress (e.g. In Progress → Resolved), and adds comments/updates per permissions.
5. Student tracks the complaint by tracking code and sees status timeline, assignment details (where available), and public updates (internal notes remain hidden).

## 5. Student workflow
- **Register:** enter USN and password (with confirmation/validation). USN is normalized (trimmed/uppercase) and must be unique.
- **Login/Logout:** sign in with USN + password; session persists; protected routes enforced.
- **Dashboard:** view real complaint statistics and recent complaints from backend (with loading/empty/error states).
- **Report issue:** choose category, describe issue, provide location details supported by the form, optionally upload allowed image (JPEG/PNG/WebP), submit to create a real complaint and receive a unique tracking ID.
- **Track issue:** search by tracking code to view complaint details, status timeline/history, assigned team/staff info (if available), and public comments/updates. Students cannot access other students’ private complaints or internal staff/admin notes.

## 6. Admin workflow
- **Login:** sign in with admin email + password (provisioned securely via CLI; no public self-registration for admin/staff).
- **Dashboard/Analytics:** view real complaint metrics, status/priority/category insights, and recent complaints (backend-derived).
- **Complaints management:** search/filter complaints, open details, review history/timeline, and manage status/priority/assignment as supported.
- **Team management:** view all teams, create teams (with duplicate prevention and validation), and use teams for staff assignment. Required teams can include **Electrician**, **Plumber**, **Technical Staff**.
- **Staff management:** create/edit staff accounts, assign staff to a team (real team ID from API), view team/member information, and deactivate staff if supported.
- **Assignment & communication:** assign/reassign complaints to team/staff, add public comments and internal notes according to permissions.

## 7. Staff workflow
- **Login:** sign in with staff email + password.
- **Dashboard/Queue:** view only assigned/scoped complaints and correct team information (backend-enforced visibility).
- **Issue handling:** open complaint details/history, add progress comments/updates, move status through allowed transitions (e.g. Open → In Progress → Resolved / reopen per rules), and mark resolved as permitted.
- **Restrictions:** cannot access admin-only management, cannot self-assign or assign others unless explicitly allowed by existing rules, and cannot view unauthorized complaints (inaccessible items are protected).

## 8. Team assignment workflow
1. Admin opens Team Management and ensures required maintenance teams exist (e.g. Electrician, Plumber, Technical Staff).
2. Admin creates/edits staff accounts and selects a team from the **real backend-fetched** dropdown (actual database team ID).
3. When a complaint arrives, Admin opens complaint details and assigns it to the appropriate team and (optionally) a specific staff member from that team.
4. Staff member sees the assigned complaint in their dashboard, works on it, and updates progress/status.
5. Student tracks the complaint and sees assignment/progress/resolution updates (public information only).

## 9. Smart complaint classification and priority suggestions
- CampusFix includes **rule-based** assistance to suggest complaint **category** and/or **priority** from user input (e.g. keywords/description patterns) to improve reporting consistency.
- Suggestions are **reviewable and non-overriding**: users/admin flows retain control and existing categories/priorities are used.
- **No external/paid AI services or API keys** are required; logic runs within the existing application codebase.

## 10. Database overview
- **Database:** MySQL with Prisma ORM.
- **Core entities:** `users`, `teams`, `issues`, `issue_comments`, `issue_status_history` (events/timeline), `staff_assignments`.
- **Key concepts:**
  - Students use `usn`; staff/admin use `email`.
  - Issues have sequential ticket numbers exposed as tracking codes (e.g. `CF-1042`), status/priority/category, location, reporter, and optional assignee/team.
  - History/events provide an auditable timeline (reported, assigned, status/priority changes, comments, reopen, etc.).
  - Internal comments are restricted to staff/admin.
- See `docs/ER_DIAGRAM.md` for a Mermaid ER diagram (documentation-only).

## 11. Technology stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, Lucide icons.
- **Backend:** Node.js, Express 5, TypeScript, Prisma ORM, Zod validation, JWT auth, bcrypt password hashing, Helmet/CORS/rate limiting, Multer uploads.
- **Database:** MySQL 8+ (InnoDB, `utf8mb4`).

## 12. Unique features
- USN-based student authentication with role-specific login identifiers (USN for students, email for staff/admin).
- End-to-end complaint lifecycle: report → assign → progress updates → resolve → track.
- Backend-enforced RBAC and issue visibility (inaccessible issues protected; internal notes hidden from students).
- Real-data dashboards/analytics and auditable issue history/timeline.
- Admin team/staff management with real API-driven team selection and assignment validation.
- Rule-based smart category/priority suggestions (no external AI dependency).
- Secure one-time admin provisioning CLI (no public admin creation endpoint).

## 13. Limitations and future scope
- **Authenticated UI/E2E testing:** some flows require valid credentials and manual browser testing; automated end-to-end UI coverage may be limited.
- **Persistent in-app notifications:** current notification service is a log-only stub; persistent notification storage/UI would require approved schema/API changes.
- **Analytics depth:** some aggregates (e.g. advanced historical/monthly trends, DB-wide average resolution metrics) may be limited by current API/data design.
- **Uploads:** stored locally in configured upload directory and served via `/uploads`; production deployments should move to secure/private object storage and harden delivery policies.
- **Documentation/UI polish:** lint warnings and bundle-size optimization may remain as low-risk follow-ups.
- **Schema changes:** no unapproved migrations were applied; future enhancements requiring schema changes need explicit review/approval.

## 14. Demonstration script (5–7 minutes)
**0:00–0:45 — Intro & problem**
- Introduce CampusFix and the campus maintenance tracking problem (lost requests, slow response, no visibility).

**0:45–1:45 — Student reports issue**
- Log in/register as student (USN flow) and show dashboard.
- Report a maintenance issue (category/description/location, optional image) and highlight smart suggestions if shown.
- Submit and show generated tracking code/confirmation.

**1:45–3:00 — Admin triage and assignment**
- Log in as admin and show real dashboard metrics and new complaint.
- Open Team Management / Staff Management to show teams (Electrician, Plumber, Technical Staff) and staff-team association.
- Assign complaint to the correct maintenance team/staff (and add note/comment if useful).

**3:00–4:15 — Staff resolves issue**
- Log in as staff (or switch account) and show scoped “assigned complaints” view.
- Open complaint, set status to **In Progress**, add progress update/comment.
- Mark complaint **Resolved** (per allowed transitions).

**4:15–5:15 — Student tracking & closure**
- Return to student tracking page, enter tracking code, and show updated status timeline/history and public resolution updates.
- Emphasize privacy: students see only their own complaints and no internal notes.

**5:15–6:30 — Architecture, security, and wrap-up**
- Briefly mention stack (React/TS + Express/TS + MySQL/Prisma), RBAC, validation, JWT/bcrypt, audit history, and rule-based suggestions.
- Close with impact and future scope (persistent notifications, richer analytics, production-grade file storage).

## 15. Common judge questions and suggested answers
**Q1: How do you ensure only the right people can see or modify complaints?**  
**A:** We use JWT authentication with backend-enforced role-based access control. Every request reloads the user/role state, routes are protected by role middleware, and issue visibility/ownership checks are enforced in services (inaccessible issues are not exposed). Students can’t see others’ private complaints, staff see scoped/assigned work, and admin-only actions (team/user management, assignment) are restricted.

**Q2: How does a student track their complaint?**  
**A:** On submission, the system generates a unique tracking code (ticket code like `CF-xxxx`). Students can search by this code to view complaint details, status timeline/history, assignment info (when available), and public updates—without exposing internal staff/admin notes.

**Q3: What happens when an issue is assigned or its status changes?**  
**A:** Admin assigns the issue to a maintenance team and optionally a staff member; the backend validates team/staff relationships and records assignment/history events. Status changes follow allowed transitions and are persisted with timestamps/history so the timeline remains auditable.

**Q4: How do you prevent fake/admin self-registration or insecure setup?**  
**A:** Public registration creates student accounts only (USN-based). Staff/admin accounts are created/managed through admin-protected APIs, and the initial admin is provisioned via a secure one-time local CLI that refuses if an admin already exists (no public admin creation endpoint).

**Q5: Is the “smart” classification using external AI?**  
**A:** No. CampusFix uses rule-based suggestions (keyword/pattern logic over existing categories/priorities) that are reviewable and non-overriding, so it works without paid APIs or external AI dependencies.

**Q6: How is data stored and protected?**  
**A:** Data is stored in MySQL via Prisma with relational integrity and audit/history tables. Passwords are hashed with bcrypt, inputs are validated (Zod), file uploads are restricted by type/size, and sensitive configuration/secrets are kept in environment variables (never exposed in docs or responses).

**Q7: What are current limitations?**  
**A:** Persistent in-app notifications are not yet implemented (log-only stub), some advanced analytics can be expanded, and production deployments should use hardened file/object storage. Some end-to-end UI tests may require valid credentials and manual verification.

**Q8: What would you build next?**  
**A:** Persistent notifications, richer SLA/response-time analytics, stronger audit/report exports, production-grade media storage, automated tests/CI, and optional multi-campus/configurable workflows. Any schema changes would be planned and approved before implementation.