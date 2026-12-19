# CampusFix Production Deployment & Operations Guide

## 1. Pre-Deployment Checklist
- Ensure `NODE_ENV=production` in `backend/.env`.
- Set a strong, unique `JWT_SECRET` (minimum 32 characters; generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
- Set `CLIENT_ORIGIN` to the exact HTTPS origin(s) of the deployed frontend (comma-separated if multiple). Localhost origins are **not** expanded in production.
- Set `APP_URL` to the public HTTPS frontend URL.
- Configure `DATABASE_URL` with TLS parameters required by your MySQL 8.0+ host.
- Never commit `backend/.env` or `frontend/.env` to version control.

## 2. Database Setup & Safe Migrations
1. Create the MySQL database with `utf8mb4`:
   ```sql
   CREATE DATABASE campusfix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Apply migrations safely in production (never run `db:reset` in production):
   ```bash
   cd backend
   npm run db:generate
   npx prisma migrate deploy
   ```
3. Provision the initial administrator account securely:
   ```bash
   npm run admin:provision
   ```

## 3. Backup & Recovery
- **Daily backup**:
  ```bash
  mysqldump --single-transaction --routines --triggers -h <host> -u <user> -p campusfix > campusfix-backup-$(date +%F).sql
  ```
- **Restore**:
  ```bash
  mysql -h <host> -u <user> -p campusfix < campusfix-backup-YYYY-MM-DD.sql
  ```
- Also back up the `UPLOAD_DIR` directory (or configure object storage) so complaint and resolution photos are preserved.

## 4. Build & Start Commands
### Backend
```bash
cd backend
npm ci
npm run db:generate
npm run typecheck
npm test
npm start
```
Verify health:
```bash
curl -f https://api.your-domain.com/api/health
```
Returns HTTP `200` when the API and MySQL database are healthy, or HTTP `503` if the database is unreachable.

### Frontend
Set `VITE_API_URL=https://api.your-domain.com/api` (plus Firebase web config variables if using Firebase Authentication for Staff/Admin portals), then build:
```bash
cd frontend
npm ci
npm run build
npm run lint
```
Serve `frontend/dist` behind a CDN or reverse proxy (Nginx, Caddy, Cloudflare, or Firebase Hosting) with HTTPS enabled and SPA fallback to `index.html`.

## 5. New & Hardened Endpoints Summary
- `PATCH /api/auth/me` — Update authenticated user's profile (`fullName`, and optional `email` for students).
- `POST /api/auth/change-password` — Rate-limited password change verifying current password.
- `POST /api/issues/:id/claim` — Staff self-accept/claim an unassigned or team-assigned complaint.
- `PATCH /api/teams/:id` — Admin team updates (`name`, `shortName`, `capacity`, `isActive`).
- Upload endpoints validate file magic bytes (JPEG, PNG, WebP) in addition to MIME type and size limits.
