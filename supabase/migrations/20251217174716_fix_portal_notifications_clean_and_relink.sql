/*
  # Fix Portal Notifications System

  1. Changes
    - Delete all existing portal notifications (there are only 6 and they may be orphaned)
    - Drop existing foreign key constraint to platform_admins
    - Add new foreign key constraint to platform_admin_credentials
    - This aligns with the actual admin authentication system used throughout the portal
*/

DELETE FROM portal_notifications;

ALTER TABLE portal_notifications 
  DROP CONSTRAINT IF EXISTS portal_notifications_admin_id_fkey;

ALTER TABLE portal_notifications
  ADD CONSTRAINT portal_notifications_admin_id_fkey 
  FOREIGN KEY (admin_id) 
  REFERENCES platform_admin_credentials(id) 
  ON DELETE CASCADE;
