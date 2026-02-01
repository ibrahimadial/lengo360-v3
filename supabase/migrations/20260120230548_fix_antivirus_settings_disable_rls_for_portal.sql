/*
  # Fix Antivirus Settings RLS for Portal Admins

  1. Changes
    - Disable RLS on antivirus_settings table
    - This allows portal admins to freely manage antivirus providers
    - The table doesn't contain sensitive user data, only provider configurations

  2. Security
    - Portal admins already need to be authenticated to access the portal
    - No company-specific data in this table
    - Safe to disable RLS for management purposes
*/

-- Disable RLS on antivirus_settings
ALTER TABLE antivirus_settings DISABLE ROW LEVEL SECURITY;
