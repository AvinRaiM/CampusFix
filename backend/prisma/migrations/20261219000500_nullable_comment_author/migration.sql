-- DropForeignKey
ALTER TABLE `issue_comments` DROP FOREIGN KEY `issue_comments_author_id_fkey`;

-- AlterTable
ALTER TABLE `issue_comments` MODIFY `author_id` CHAR(36) NULL;

-- AddForeignKey
ALTER TABLE `issue_comments` ADD CONSTRAINT `issue_comments_author_id_fkey` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
