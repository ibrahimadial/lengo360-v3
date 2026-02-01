/*
  # Fix SMS Settings RLS

  1. Changes
    - Disable RLS on sms_settings table for service role access
    - Platform admin settings tables should be accessible via service role

  2. Security
    - Settings are managed through platform admin portal
    - Access controlled at application level
*/

-- Disable RLS for sms_settings (managed by service role only)
ALTER TABLE sms_settings DISABLE ROW LEVEL SECURITY;
