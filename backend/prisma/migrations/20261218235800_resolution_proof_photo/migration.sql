-- AlterTable
ALTER TABLE `issues`
    ADD COLUMN `resolution_image_path` VARCHAR(255) NULL,
    ADD COLUMN `previous_resolution_image_path` VARCHAR(255) NULL;
