-- Safe additive enum expansion for admin new-complaint notifications
ALTER TABLE `notifications`
  MODIFY COLUMN `type` ENUM(
    'COMPLAINT_RESOLVED',
    'COMPLAINT_REOPENED_CONFIRMATION',
    'COMPLAINT_REOPENED_STAFF',
    'COMPLAINT_CONFIRMED_CLOSED',
    'COMPLAINT_ASSIGNED',
    'COMPLAINT_CREATED'
  ) NOT NULL;
