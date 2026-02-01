/*
  # Add Finance Role to Platform Admin Credentials

  1. Changes
    - Update CHECK constraint on platform_admin_credentials.role to include 'finance'
    - Allows finance administrators to manage financial aspects of the platform

  2. Notes
    - Finance role will have access to invoicing, payments, and financial reports
    - Maintains existing roles: super_admin, admin, support
*/

-- Drop existing constraint
ALTER TABLE platform_admin_credentials DROP CONSTRAINT IF EXISTS platform_admin_credentials_role_check;

-- Add new constraint with finance role
ALTER TABLE platform_admin_credentials ADD CONSTRAINT platform_admin_credentials_role_check 
  CHECK (role IN ('super_admin', 'admin', 'support', 'finance'));