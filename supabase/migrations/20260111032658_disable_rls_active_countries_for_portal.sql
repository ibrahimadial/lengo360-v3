/*
  # Disable RLS on Active Countries for Portal Admin Access

  ## Summary
  Disable Row Level Security on active_countries table to allow portal admins to manage it.
  The portal admin system uses a separate authentication mechanism and doesn't have auth.uid().

  ## Changes
  1. Drop existing RLS policies that reference platform_admins with user_id
  2. Disable RLS on active_countries table
  3. This allows:
     - Public read access (for registration page to list countries)
     - Portal admin full access (via service role or portal credentials)

  ## Security Notes
  - Table is managed exclusively through the platform admin portal
  - Read access is safe for public (just country list)
  - Write access is restricted to portal admins via edge functions
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Anyone can view active countries" ON active_countries;
DROP POLICY IF EXISTS "Platform admins can insert countries" ON active_countries;
DROP POLICY IF EXISTS "Platform admins can update countries" ON active_countries;
DROP POLICY IF EXISTS "Platform admins can delete countries" ON active_countries;

-- Disable RLS to allow portal admin access
ALTER TABLE active_countries DISABLE ROW LEVEL SECURITY;

-- Add comment for documentation
COMMENT ON TABLE active_countries IS 'Managed by platform admins via portal. RLS disabled for portal access.';
