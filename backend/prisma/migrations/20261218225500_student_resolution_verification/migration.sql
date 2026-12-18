-- Student Resolution Verification, Complaint Reopening, and Persistent Notifications (MySQL 8.0+)
--
-- Apply with: cd backend && npm run db:deploy

-- AlterTable: issues
ALTER TABLE `issues`
    MODIFY COLUMN `status` ENUM('OPEN', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'REOPENED', 'CLOSED', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    ADD COLUMN `resolved_by_id` CHAR(36) NULL,
    ADD COLUMN `previous_resolved_by_id` CHAR(36) NULL,
    ADD COLUMN `reopened_by_id` CHAR(36) NULL,
    ADD COLUMN `verification_status` ENUM('NONE', 'PENDING', 'CONFIRMED', 'REJECTED') NOT NULL DEFAULT 'NONE',
    ADD COLUMN `reopen_count` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `previous_resolved_at` DATETIME(3) NULL,
    ADD COLUMN `confirmed_at` DATETIME(3) NULL,
    ADD COLUMN `reopened_at` DATETIME(3) NULL;

-- Backfill any historical RESOLVED rows into the verified CLOSED terminal state
UPDATE `issues`
SET
    `status` = 'CLOSED',
    `verification_status` = 'CONFIRMED',
    `confirmed_at` = COALESCE(`resolved_at`, `updated_at`)
WHERE `status` = 'RESOLVED';

-- AlterTable: issue_status_history
ALTER TABLE `issue_status_history`
    MODIFY COLUMN `type` ENUM('REPORTED', 'ASSIGNED', 'STATUS_CHANGED', 'PRIORITY_CHANGED', 'COMMENTED', 'REOPENED', 'STUDENT_CONFIRMED') NOT NULL,
    MODIFY COLUMN `from_status` ENUM('OPEN', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'REOPENED', 'CLOSED', 'RESOLVED') NULL,
    MODIFY COLUMN `to_status` ENUM('OPEN', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'REOPENED', 'CLOSED', 'RESOLVED') NULL;

-- CreateTable: notifications
CREATE TABLE `notifications` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `issue_id` CHAR(36) NOT NULL,
    `type` ENUM('COMPLAINT_RESOLVED', 'COMPLAINT_REOPENED_CONFIRMATION', 'COMPLAINT_REOPENED_STAFF', 'COMPLAINT_CONFIRMED_CLOSED') NOT NULL,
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

-- CreateIndex
CREATE INDEX `issues_verification_status_idx` ON `issues`(`verification_status`);
CREATE INDEX `issues_resolved_by_id_idx` ON `issues`(`resolved_by_id`);

-- AddForeignKey
ALTER TABLE `issues` ADD CONSTRAINT `issues_resolved_by_id_fkey` FOREIGN KEY (`resolved_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `issues` ADD CONSTRAINT `issues_previous_resolved_by_id_fkey` FOREIGN KEY (`previous_resolved_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `issues` ADD CONSTRAINT `issues_reopened_by_id_fkey` FOREIGN KEY (`reopened_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
