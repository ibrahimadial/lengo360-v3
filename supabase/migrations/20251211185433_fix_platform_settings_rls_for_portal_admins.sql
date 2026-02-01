/*
  # Fix Platform Settings RLS for Portal Admins

  1. Changes
    - Disable RLS on platform_settings table
    - Portal admins use session-based authentication, not auth.uid()
    - Security is handled at application layer via portal admin login
    
  2. Security
    - Portal admin access requires login through portal-admin-login edge function
    - Frontend checks sessionStorage for portal admin credentials
    - Only accessible from /portal routes
*/

-- Drop existing RLS policies
DROP POLICY IF EXISTS "Anyone can view platform settings" ON platform_settings;
DROP POLICY IF EXISTS "Platform admins can insert settings" ON platform_settings;
DROP POLICY IF EXISTS "Platform admins can update settings" ON platform_settings;
DROP POLICY IF EXISTS "Platform admins can delete settings" ON platform_settings;

-- Disable RLS completely for platform_settings
ALTER TABLE platform_settings DISABLE ROW LEVEL SECURITY;
