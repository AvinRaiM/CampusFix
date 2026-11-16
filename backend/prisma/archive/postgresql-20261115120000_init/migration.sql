-- CampusFix initial schema.
-- Generated with `prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script`
-- and extended with database constraints Prisma cannot declare.
--
-- Apply with: cd backend && npm run db:deploy
-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STUDENT', 'STAFF', 'ADMIN');

-- CreateEnum
CREATE TYPE "IssueStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "IssueCategory" AS ENUM ('ELECTRICAL', 'PLUMBING', 'FURNITURE', 'CLEANLINESS', 'IT_NETWORK', 'OTHER');

-- CreateEnum
CREATE TYPE "IssueEventType" AS ENUM ('REPORTED', 'ASSIGNED', 'STATUS_CHANGED', 'PRIORITY_CHANGED', 'COMMENTED', 'REOPENED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "team_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "short_name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 6,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issues" (
    "id" UUID NOT NULL,
    "ticket_number" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "IssueCategory" NOT NULL,
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "status" "IssueStatus" NOT NULL DEFAULT 'OPEN',
    "building" TEXT NOT NULL,
    "room_number" TEXT,
    "image_path" TEXT,
    "reported_by_id" UUID NOT NULL,
    "assigned_team_id" UUID,
    "assigned_staff_id" UUID,
    "due_at" TIMESTAMP(3),
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issue_status_history" (
    "id" UUID NOT NULL,
    "issue_id" UUID NOT NULL,
    "actor_id" UUID,
    "type" "IssueEventType" NOT NULL,
    "from_status" "IssueStatus",
    "to_status" "IssueStatus",
    "from_priority" "Priority",
    "to_priority" "Priority",
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issue_comments" (
    "id" UUID NOT NULL,
    "issue_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "is_internal" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "issue_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_assignments" (
    "id" UUID NOT NULL,
    "issue_id" UUID NOT NULL,
    "staff_id" UUID,
    "team_id" UUID NOT NULL,
    "assigned_by_id" UUID NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unassigned_at" TIMESTAMP(3),
    "note" TEXT,

    CONSTRAINT "staff_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_team_id_idx" ON "users"("team_id");

-- CreateIndex
CREATE UNIQUE INDEX "teams_name_key" ON "teams"("name");

-- CreateIndex
CREATE UNIQUE INDEX "teams_short_name_key" ON "teams"("short_name");

-- CreateIndex
CREATE UNIQUE INDEX "issues_ticket_number_key" ON "issues"("ticket_number");

-- CreateIndex
CREATE INDEX "issues_status_idx" ON "issues"("status");

-- CreateIndex
CREATE INDEX "issues_priority_idx" ON "issues"("priority");

-- CreateIndex
CREATE INDEX "issues_category_idx" ON "issues"("category");

-- CreateIndex
CREATE INDEX "issues_building_idx" ON "issues"("building");

-- CreateIndex
CREATE INDEX "issues_reported_by_id_idx" ON "issues"("reported_by_id");

-- CreateIndex
CREATE INDEX "issues_assigned_team_id_idx" ON "issues"("assigned_team_id");

-- CreateIndex
CREATE INDEX "issues_assigned_staff_id_idx" ON "issues"("assigned_staff_id");

-- CreateIndex
CREATE INDEX "issues_created_at_idx" ON "issues"("created_at" DESC);

-- CreateIndex
CREATE INDEX "issues_status_priority_idx" ON "issues"("status", "priority");

-- CreateIndex
CREATE INDEX "issues_assigned_team_id_status_idx" ON "issues"("assigned_team_id", "status");

-- CreateIndex
CREATE INDEX "issue_status_history_issue_id_created_at_idx" ON "issue_status_history"("issue_id", "created_at");

-- CreateIndex
CREATE INDEX "issue_status_history_actor_id_idx" ON "issue_status_history"("actor_id");

-- CreateIndex
CREATE INDEX "issue_comments_issue_id_created_at_idx" ON "issue_comments"("issue_id", "created_at");

-- CreateIndex
CREATE INDEX "issue_comments_author_id_idx" ON "issue_comments"("author_id");

-- CreateIndex
CREATE INDEX "staff_assignments_issue_id_idx" ON "staff_assignments"("issue_id");

-- CreateIndex
CREATE INDEX "staff_assignments_staff_id_idx" ON "staff_assignments"("staff_id");

-- CreateIndex
CREATE INDEX "staff_assignments_team_id_idx" ON "staff_assignments"("team_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_reported_by_id_fkey" FOREIGN KEY ("reported_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_assigned_team_id_fkey" FOREIGN KEY ("assigned_team_id") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_assigned_staff_id_fkey" FOREIGN KEY ("assigned_staff_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_status_history" ADD CONSTRAINT "issue_status_history_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_status_history" ADD CONSTRAINT "issue_status_history_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_comments" ADD CONSTRAINT "issue_comments_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_comments" ADD CONSTRAINT "issue_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_assignments" ADD CONSTRAINT "staff_assignments_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_assignments" ADD CONSTRAINT "staff_assignments_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_assignments" ADD CONSTRAINT "staff_assignments_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_assignments" ADD CONSTRAINT "staff_assignments_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Constraints that Prisma's schema language cannot express.
-- ---------------------------------------------------------------------------

-- A team cannot have a nonsensical capacity.
ALTER TABLE "teams"
  ADD CONSTRAINT "teams_capacity_check" CHECK ("capacity" BETWEEN 1 AND 100);

-- Ticket numbers are positive sequential identifiers.
ALTER TABLE "issues"
  ADD CONSTRAINT "issues_ticket_number_check" CHECK ("ticket_number" > 0);

-- An issue cannot be resolved before it was reported.
ALTER TABLE "issues"
  ADD CONSTRAINT "issues_resolved_after_created_check"
  CHECK ("resolved_at" IS NULL OR "resolved_at" >= "created_at");

-- An assignment cannot end before it starts.
ALTER TABLE "staff_assignments"
  ADD CONSTRAINT "staff_assignments_unassigned_after_assigned_check"
  CHECK ("unassigned_at" IS NULL OR "unassigned_at" >= "assigned_at");

-- Comments cannot be blank or whitespace-only.
ALTER TABLE "issue_comments"
  ADD CONSTRAINT "issue_comments_body_not_blank_check"
  CHECK (length(btrim("body")) > 0);

-- At most one active assignment per issue. Closed assignments are kept as
-- history, so only rows with unassigned_at IS NULL are covered.
CREATE UNIQUE INDEX "staff_assignments_one_active_per_issue"
  ON "staff_assignments" ("issue_id")
  WHERE "unassigned_at" IS NULL;