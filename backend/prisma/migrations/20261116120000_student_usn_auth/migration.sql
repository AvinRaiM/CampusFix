-- Student USN authentication.
--
-- Adds a nullable unique USN for student accounts and allows staff/admin-only
-- email and full-name columns to be empty for students. Existing users keep
-- their current values, and no column or row is removed.

-- AlterTable
ALTER TABLE `users`
    ADD COLUMN `usn` VARCHAR(20) NULL,
    MODIFY COLUMN `email` VARCHAR(254) NULL,
    MODIFY COLUMN `full_name` VARCHAR(120) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `users_usn_key` ON `users`(`usn`);
