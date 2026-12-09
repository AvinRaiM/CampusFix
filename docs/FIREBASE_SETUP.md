# CampusFix — Firebase Authentication & Email Notifications

This guide covers the staff/admin Firebase authentication integration and the
automated email notification workflow.

CampusFix keeps three independent portals:

| Portal | URL | Authentication | CampusFix role required |
| --- | --- | --- | --- |
| Student | `/login` | USN + password (existing) | `STUDENT` |
| Maintenance staff | `/staff/login` | Google **or** email/password via Firebase | `STAFF` |
| Administrator | `/admin/login` | Google **or** email/password via Firebase | `ADMIN` |

Firebase proves **identity only**. The CampusFix database remains the source of
truth for roles and authorization. A Google account, by itself, never grants
staff or admin access.

---

## 1. Firebase Console setup

1. Create a project at <https://console.firebase.google.com>.
2. **Authentication → Sign-in method**
   - Enable **Google**.
   - Enable **Email/Password**.
   - Leave public sign-up disabled at the application level: there is no public
     staff/admin registration page.
3. **Authentication → Settings → Authorized domains**
   - Add `localhost` for local development.
   - Add the production frontend domain (for example `campusfix.example.edu`).
4. **Project settings → General → Your apps → Web app**
   - Register a web app and copy the public SDK configuration. These values go
     into `frontend/.env` (see below). They are not secrets.
5. **Project settings → Service accounts → Generate new private key**
   - Copy the service-account values into `backend/.env`. Never commit this JSON
     and never expose it to the frontend.
6. **Firestore**
   - Create a Firestore database (needed for UID mapping and email delivery).
   - Recommended rules: deny all direct client access, because the Admin SDK
     bypasses rules and the Trigger Email extension runs server-side:

     ```js
     rules_version = '2';
     service cloud.firestore {
       match /databases/{database}/documents {
         match /{document=**} {
           allow read, write: if false;
         }
       }
     }
     ```
7. **Extensions → Trigger Email** (official Firebase extension)
   - Install and configure your SMTP provider (SendGrid, Mailgun, Gmail app
     password for testing, etc.).
   - Set the collection to `mail` (or match `FIREBASE_MAIL_COLLECTION`).
   - Set the default sender to the same address as `EMAIL_FROM`.
   - The backend writes documents to this collection; the extension sends them.
8. **Firebase Authentication users**
   - Google sign-in works for any Google account, but CampusFix rejects the
     login unless the verified email exists in the database with the required
     role.
   - Email/password accounts must exist in Firebase **and** in the CampusFix
     database with the same verified email.

---

## 2. Required environment variables

### `backend/.env`

```dotenv
# Firebase Admin SDK — either the three values…
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# …or the whole service-account JSON on one line instead.
FIREBASE_SERVICE_ACCOUNT_JSON=

# Optional tuning
FIREBASE_MAIL_COLLECTION=mail
FIREBASE_REQUIRE_VERIFIED_EMAIL=false

# Email notifications
EMAIL_FROM=CampusFix <no-reply@your-verified-domain.example>
EMAIL_REPLY_TO=
APP_URL=http://localhost:5173
```

> Keep the escaped `\n` sequences when pasting `FIREBASE_PRIVATE_KEY` into a
> `.env` file; the backend normalises them at startup.

If these values are absent the backend still boots. `/api/auth/firebase`
returns a clear `FIREBASE_NOT_CONFIGURED` error and emails fall back to a
log-only mode.

### `frontend/.env`

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

Restart the Vite dev server after changing `.env`. When these values are
missing the portal pages show a configuration notice and disable sign-in.

---

## 3. How authorization works

`POST /api/auth/firebase` accepts:

```json
{ "idToken": "<Firebase ID token>", "portal": "staff" }
```

The backend:

1. Verifies the ID token with the Firebase Admin SDK (including revocation).
2. Optionally requires `email_verified` (`FIREBASE_REQUIRE_VERIFIED_EMAIL`).
3. Finds the CampusFix user by verified email.
4. Requires `portal: "staff"` → role `STAFF`, or `portal: "admin"` → role
   `ADMIN`, and `isActive = true`.
5. Issues the normal CampusFix JWT. All existing middleware, visibility rules,
   and role checks continue to apply.

Rejected cases:

- Unknown email / wrong role → **“This account is not authorized to access this portal. Contact the CampusFix administrator.”**
- Inactive account → **“This account has been disabled. Contact the CampusFix administrator.”**
- Expired/revoked token → re-authentication message with code `INVALID_FIREBASE_TOKEN`.

On successful sign-in the Firebase UID is mapped to the CampusFix user in the
Firestore collection `campusfixUserMappings` (best-effort, non-blocking).

---

## 4. Provisioning staff and admin accounts

### New accounts (admin dashboard)

When an administrator creates a staff/admin account through `POST /api/users`:

1. The database record is created with role `STAFF` or `ADMIN`.
2. If Firebase is configured, a matching Firebase email/password account is
   created.
3. An invitation email is queued with a time-limited Firebase “set your
   password” link.

There is no public staff/admin registration endpoint.

### Existing accounts (CLI)

Existing database accounts can be provisioned into Firebase with:

```bash
cd backend
npm run firebase:invite -- staff@campus.edu admin@campus.edu
```

The command creates the Firebase identity if needed and queues the invitation
email. It never prints the placeholder password.

### Google-only staff/admin

An administrator can add a database user whose email matches the person’s
Google account. No Firebase user creation is required for Google sign-in; the
database role is what grants access.

---

## 5. Email notification events

| Event | Recipient | Template subject |
| --- | --- | --- |
| New complaint | Every active `STAFF` user with an email | `CampusFix – New Classroom Maintenance Complaint` |
| Student confirmation | Reporting student, only if they registered an email | `CampusFix – Your Complaint Has Been Registered` |
| Status → In progress / Resolved | Reporting student, only if they have an email | `CampusFix – Complaint Status Updated` |
| Staff/admin invitation | Newly authorized user | `CampusFix – Staff Account Invitation` |
| Password recovery | Firebase user | Firebase's secure reset email |

Staff complaint notifications include category, priority, building/classroom,
and description. They **never** include the student's USN.

Emails are written to the Firestore `mail` collection by the backend. No email
credentials are used in the frontend. If Firebase/Firestore is not configured,
the email service logs a redacted `[email:log-only]` line instead of sending.

---

## 6. Frontend routes and UX

- `/login` — student USN portal, links to the staff/admin portals.
- `/register` — student registration; optional email field.
- `/staff/login` — Google, staff email/password, forgot password.
- `/admin/login` — Google, administrator email/password, forgot password.
- `/staff`, `/admin` remain protected by the existing `ProtectedRoute` role checks.

Error messages cover invalid credentials, unauthorized email, disabled account,
cancelled Google popup, network failures, unverified email (when enforced),
password reset sent, duplicate account, and expired sessions.

---

## 7. Testing checklist

### Automated

```bash
cd backend && npm run typecheck
cd frontend && npm run build
cd frontend && npm run lint
```

### Manual (requires a real Firebase project)

1. Authorized staff Google login → `/staff`.
2. Unauthorized Google account → not-authorized message, no CampusFix session.
3. Authorized admin Google login → `/admin`.
4. Unauthorized admin attempt from a staff account → rejected.
5. Staff email/password login → `/staff`.
6. Admin email/password login → `/admin`.
7. Student USN/password login → `/student` (unchanged).
8. Student registration with only USN → succeeds; with optional email → succeeds.
9. Forgot password on staff/admin portal → Firebase reset email arrives.
10. Student submits a complaint → staff email queued (no USN included).
11. Student with registered email receives the confirmation email.
12. Staff changes status to In progress / Resolved → student receives an update.
13. Student token cannot open `/staff` or `/admin`; staff token cannot open `/admin`.
14. Logout clears both the CampusFix JWT and the Firebase web session; expired
    tokens return to the appropriate sign-in flow.

### What cannot be verified without credentials

- Real Google popup sign-in.
- Real Firebase email/password authentication and password reset delivery.
- Firestore Trigger Email delivery through your SMTP provider.
- Authorization of real staff/admin accounts.

These are configuration-dependent and must be tested in your Firebase project.
