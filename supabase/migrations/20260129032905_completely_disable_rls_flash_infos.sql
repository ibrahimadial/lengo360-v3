/*
  # Disable RLS Completely for Flash Infos

  1. Changes
    - Drop all existing policies on flash_infos
    - Disable RLS completely
    - Access controlled at application level (portal authentication)

  2. Security
    - Only portal admins can access the management interface
    - Application-level security through PortalSecurityContext
    - Similar approach to other portal-managed tables
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Anyone can view active flash infos" ON flash_infos;
DROP POLICY IF EXISTS "Portal admins can view all flash infos" ON flash_infos;
DROP POLICY IF EXISTS "Portal admins can insert flash infos" ON flash_infos;
DROP POLICY IF EXISTS "Portal admins can update flash infos" ON flash_infos;
DROP POLICY IF EXISTS "Portal admins can delete flash infos" ON flash_infos;

-- Disable RLS completely
ALTER TABLE flash_infos DISABLE ROW LEVEL SECURITY;

-- Add comment for documentation
COMMENT ON TABLE flash_infos IS 'Flash info messages managed exclusively by portal admins. RLS disabled as access is controlled at application level through portal authentication and PortalSecurityContext.';
