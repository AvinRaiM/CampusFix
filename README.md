# CampusFix

Smart Campus Issue Reporting and Maintenance Management System.

CampusFix lets students report campus issues (electrical, plumbing, furniture, cleanliness, network, and more), lets staff resolve assigned work orders, and gives administrators a dashboard for tracking and assigning issues.

## Tech Stack

**Frontend**
- React.js + Vite
- TypeScript
- Tailwind CSS
- shadcn/ui
- Framer Motion (optional)

**Backend**
- Node.js + Express.js
- TypeScript
- REST API
- JWT Authentication

**Database**
- PostgreSQL
- Prisma ORM

## Project Structure

```
CampusFix/
├── frontend/          # React + Vite + TypeScript client
├── backend/           # Express + TypeScript REST API
├── database/          # SQL schema reference
├── README.md
└── .gitignore
```

Source folders and files are scaffolded. Application code, dependencies, and configuration will be added in the next steps.

## Getting Started

> Dependencies and configuration files (such as `package.json`, `vite.config.ts`, `tailwind.config.js`, and `tsconfig.json`) are intentionally not created yet.

### 1. Frontend

```bash
cd frontend
npm create vite@latest . -- --template react-ts
npm install
```

Then add Tailwind CSS and shadcn/ui following their official setup guides.

### 2. Backend

```bash
cd backend
npm init -y
npm install express cors dotenv jsonwebtoken bcrypt
npm install -D typescript ts-node-dev @types/node @types/express @types/cors
npx tsc --init
```

### 3. Database

```bash
cd backend
npm install -D prisma
npm install @prisma/client
npx prisma init
```

Set `DATABASE_URL` in `backend/.env` (copy from `backend/.env.example`). Never commit real credentials.

### 4. Run

- Frontend: `npm run dev` inside `frontend/`
- Backend: `npm run dev` inside `backend/`

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in local values. The `.env` file is git-ignored.

## Roles

- **Student** — report issues and track their status
- **Staff** — view assigned issues and update progress
- **Admin** — manage users, assign issues, and review analytics

## Status

Scaffolding stage. No application code has been written yet.
