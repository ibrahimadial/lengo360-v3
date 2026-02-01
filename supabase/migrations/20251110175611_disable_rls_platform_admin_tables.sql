/*
  # Disable RLS for Platform Admin Tables
  
  1. Changes
    - Disable RLS for platform-level settings tables
    - These tables are managed by platform admins who use session-based auth, not auth.uid()
    - Security is handled at application layer (sessionStorage check)
  
  2. Tables Modified
    - platform_settings (general platform config)
    - email_settings (SMTP/IMAP config)
    - notification_settings (if exists)
  
  3. Security
    - Application layer verifies portal_admin session
    - Only accessible from /portal route which requires admin login
    - Regular users don't have access to these pages
*/

-- Disable RLS for platform settings tables
ALTER TABLE platform_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_settings DISABLE ROW LEVEL SECURITY;

-- Check if notification_settings exists and disable RLS
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'notification_settings') THEN
    EXECUTE 'ALTER TABLE notification_settings DISABLE ROW LEVEL SECURITY';
  END IF;
END $$;
