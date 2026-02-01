/*
  # Fix deleted_companies foreign key constraint

  1. Changes
    - Remove foreign key constraint on deleted_by
    - Make deleted_by nullable to accept platform admin IDs
    - Add platform_admin_id field for tracking which admin deleted it

  2. Security
    - Maintain RLS policies
*/

-- Drop the existing foreign key constraint
ALTER TABLE deleted_companies
DROP CONSTRAINT IF EXISTS deleted_companies_deleted_by_fkey;

-- Make deleted_by nullable (it might be a platform admin, not an auth user)
ALTER TABLE deleted_companies
ALTER COLUMN deleted_by DROP NOT NULL;

-- Add a new column for platform admin ID
ALTER TABLE deleted_companies
ADD COLUMN IF NOT EXISTS platform_admin_id text;

-- Add comment explaining the fields
COMMENT ON COLUMN deleted_companies.deleted_by IS 'User ID from auth.users if deleted by a regular user';
COMMENT ON COLUMN deleted_companies.platform_admin_id IS 'Platform admin ID if deleted by platform administrator';
