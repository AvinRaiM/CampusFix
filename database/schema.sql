-- CampusFix database schema (MySQL 8.0+)
--
-- This file mirrors the latest Prisma schema (backend/prisma/schema.prisma)
-- through all 7 applied migrations in backend/prisma/migrations/.
-- It is provided for review and for tools that read a single SQL file.
-- The migration files remain the source of truth for Prisma Migrate.
--
-- Regenerated with:
--   cd backend && npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script
-- and extended with the CHECK constraints Prisma cannot declare.
--
-- The database and tables use the case-insensitive utf8mb4_unicode_ci
-- collation, so Prisma `contains` filters match regardless of case.
--
-- Apply with: cd backend && npm run db:deploy

CREATE DATABASE IF NOT EXISTS `campusfix`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE `campusfix`;

-- CreateTable
CREATE TABLE `users` (
    `id` CHAR(36) NOT NULL,
    `usn` VARCHAR(20) NULL,
    `email` VARCHAR(254) NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `full_name` VARCHAR(120) NULL,
    `role` ENUM('STUDENT', 'STAFF', 'ADMIN') NOT NULL DEFAULT 'STUDENT',
    `team_id` CHAR(36) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_usn_key`(`usn`),
    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_role_idx`(`role`),
    INDEX `users_team_id_idx`(`team_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `teams` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `short_name` VARCHAR(40) NOT NULL,
    `capacity` INTEGER NOT NULL DEFAULT 6,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `teams_name_key`(`name`),
    UNIQUE INDEX `teams_short_name_key`(`short_name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `issues` (
    `id` CHAR(36) NOT NULL,
    `ticket_number` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(140) NOT NULL,
    `description` TEXT NOT NULL,
    `category` ENUM('ELECTRICAL', 'PLUMBING', 'FURNITURE', 'CLEANLINESS', 'IT_NETWORK', 'OTHER') NOT NULL,
    `priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM',
    `status` ENUM('OPEN', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'REOPENED', 'CLOSED', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    `building` VARCHAR(120) NOT NULL,
    `room_number` VARCHAR(120) NULL,
    `image_path` VARCHAR(255) NULL,
    `resolution_image_path` VARCHAR(255) NULL,
    `previous_resolution_image_path` VARCHAR(255) NULL,
    `reported_by_id` CHAR(36) NOT NULL,
    `assigned_team_id` CHAR(36) NULL,
    `assigned_staff_id` CHAR(36) NULL,
    `resolved_by_id` CHAR(36) NULL,
    `previous_resolved_by_id` CHAR(36) NULL,
    `reopened_by_id` CHAR(36) NULL,
    `verification_status` ENUM('NONE', 'PENDING', 'CONFIRMED', 'REJECTED') NOT NULL DEFAULT 'NONE',
    `reopen_count` INTEGER NOT NULL DEFAULT 0,
    `due_at` DATETIME(3) NULL,
    `resolved_at` DATETIME(3) NULL,
    `previous_resolved_at` DATETIME(3) NULL,
    `confirmed_at` DATETIME(3) NULL,
    `reopened_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `issues_ticket_number_key`(`ticket_number`),
    INDEX `issues_status_idx`(`status`),
    INDEX `issues_verification_status_idx`(`verification_status`),
    INDEX `issues_priority_idx`(`priority`),
    INDEX `issues_category_idx`(`category`),
    INDEX `issues_building_idx`(`building`),
    INDEX `issues_reported_by_id_idx`(`reported_by_id`),
    INDEX `issues_assigned_team_id_idx`(`assigned_team_id`),
    INDEX `issues_assigned_staff_id_idx`(`assigned_staff_id`),
    INDEX `issues_resolved_by_id_idx`(`resolved_by_id`),
    INDEX `issues_created_at_idx`(`created_at` DESC),
    INDEX `issues_status_priority_idx`(`status`, `priority`),
    INDEX `issues_assigned_team_id_status_idx`(`assigned_team_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `issue_status_history` (
    `id` CHAR(36) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `actor_id` CHAR(36) NULL,
    `type` ENUM('REPORTED', 'ASSIGNED', 'STATUS_CHANGED', 'PRIORITY_CHANGED', 'COMMENTED', 'REOPENED', 'STUDENT_CONFIRMED') NOT NULL,
    `from_status` ENUM('OPEN', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'REOPENED', 'CLOSED', 'RESOLVED') NULL,
    `to_status` ENUM('OPEN', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'REOPENED', 'CLOSED', 'RESOLVED') NULL,
    `from_priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NULL,
    `to_priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NULL,
    `note` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `issue_status_history_issue_id_created_at_idx`(`issue_id`, `created_at`),
    INDEX `issue_status_history_actor_id_idx`(`actor_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `issue_comments` (
    `id` CHAR(36) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `author_id` CHAR(36) NULL,
    `body` TEXT NOT NULL,
    `is_internal` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `issue_comments_issue_id_created_at_idx`(`issue_id`, `created_at`),
    INDEX `issue_comments_author_id_idx`(`author_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `staff_assignments` (
    `id` CHAR(36) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `staff_id` CHAR(36) NULL,
    `team_id` CHAR(36) NOT NULL,
    `assigned_by_id` CHAR(36) NOT NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `unassigned_at` DATETIME(3) NULL,
    `note` TEXT NULL,

    INDEX `staff_assignments_issue_id_idx`(`issue_id`),
    INDEX `staff_assignments_staff_id_idx`(`staff_id`),
    INDEX `staff_assignments_team_id_idx`(`team_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `type` ENUM('COMPLAINT_RESOLVED', 'COMPLAINT_REOPENED_CONFIRMATION', 'COMPLAINT_REOPENED_STAFF', 'COMPLAINT_CONFIRMED_CLOSED', 'COMPLAINT_ASSIGNED', 'COMPLAINT_CREATED') NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `message` TEXT NOT NULL,
    `dedupe_key` VARCHAR(160) NULL,
    `is_read` BOOLEAN NOT NULL DEFAULT false,
    `read_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `notifications_dedupe_key_key`(`dedupe_key`),
    INDEX `notifications_user_id_is_read_created_at_idx`(`user_id`, `is_read`, `created_at` DESC),
    INDEX `notifications_issue_id_idx`(`issue_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issues` ADD CONSTRAINT `issues_reported_by_id_fkey` FOREIGN KEY (`reported_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issues` ADD CONSTRAINT `issues_assigned_team_id_fkey` FOREIGN KEY (`assigned_team_id`) REFERENCES `teams`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issues` ADD CONSTRAINT `issues_assigned_staff_id_fkey` FOREIGN KEY (`assigned_staff_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issues` ADD CONSTRAINT `issues_resolved_by_id_fkey` FOREIGN KEY (`resolved_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issues` ADD CONSTRAINT `issues_previous_resolved_by_id_fkey` FOREIGN KEY (`previous_resolved_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issues` ADD CONSTRAINT `issues_reopened_by_id_fkey` FOREIGN KEY (`reopened_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issue_status_history` ADD CONSTRAINT `issue_status_history_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issue_status_history` ADD CONSTRAINT `issue_status_history_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issue_comments` ADD CONSTRAINT `issue_comments_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `issue_comments` ADD CONSTRAINT `issue_comments_author_id_fkey` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `staff_assignments` ADD CONSTRAINT `staff_assignments_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `staff_assignments` ADD CONSTRAINT `staff_assignments_staff_id_fkey` FOREIGN KEY (`staff_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `staff_assignments` ADD CONSTRAINT `staff_assignments_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `staff_assignments` ADD CONSTRAINT `staff_assignments_assigned_by_id_fkey` FOREIGN KEY (`assigned_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Constraints that Prisma's schema language cannot express.
-- MySQL enforces CHECK constraints from 8.0.16 onward.
-- ---------------------------------------------------------------------------

-- A team cannot have a nonsensical capacity.
ALTER TABLE `teams`
  ADD CONSTRAINT `teams_capacity_check` CHECK (`capacity` BETWEEN 1 AND 100);

-- An issue cannot be resolved before it was reported.
ALTER TABLE `issues`
  ADD CONSTRAINT `issues_resolved_after_created_check`
  CHECK (`resolved_at` IS NULL OR `resolved_at` >= `created_at`);

-- An assignment cannot end before it starts.
ALTER TABLE `staff_assignments`
  ADD CONSTRAINT `staff_assignments_unassigned_after_assigned_check`
  CHECK (`unassigned_at` IS NULL OR `unassigned_at` >= `assigned_at`);

-- Comments cannot be blank or whitespace-only.
ALTER TABLE `issue_comments`
  ADD CONSTRAINT `issue_comments_body_not_blank_check`
  CHECK (CHAR_LENGTH(TRIM(`body`)) > 0);

-- ---------------------------------------------------------------------------
-- Note: PostgreSQL enforced "at most one active assignment per issue" with a
-- partial unique index (`WHERE unassigned_at IS NULL`). MySQL has no partial
-- indexes, so the same rule is enforced by issueService.assignIssue(): it locks
-- the issue row (SELECT ... FOR UPDATE) and closes the previous active
-- assignment inside one transaction.
-- ---------------------------------------------------------------------------
