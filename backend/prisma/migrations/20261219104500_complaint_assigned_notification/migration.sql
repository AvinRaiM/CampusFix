-- Safe additive enum expansion for staff assignment notifications
ALTER TABLE `notifications`
  MODIFY COLUMN `type` ENUM(
    'COMPLAINT_RESOLVED',
    'COMPLAINT_REOPENED_CONFIRMATION',
    'COMPLAINT_REOPENED_STAFF',
    'COMPLAINT_CONFIRMED_CLOSED',
    'COMPLAINT_ASSIGNED'
  ) NOT NULL;
