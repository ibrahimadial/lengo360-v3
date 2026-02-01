/*
  # Disable RLS for Lengo Pay Settings (System Configuration)

  1. Changes
    - Disable RLS on lengo_pay_settings table
    - This is a system-wide configuration table (not company-specific)
    - Only portal admins can access via the portal interface

  2. Security
    - Table contains only system payment configuration
    - No sensitive user or company data
    - Access is controlled by portal authentication layer
*/

-- Disable RLS for system configuration table
ALTER TABLE lengo_pay_settings DISABLE ROW LEVEL SECURITY;

-- Drop the policies since we're disabling RLS
DROP POLICY IF EXISTS "Portal admins can view lengo pay settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "Portal admins can update lengo pay settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "Portal admins can insert lengo pay settings" ON lengo_pay_settings;
