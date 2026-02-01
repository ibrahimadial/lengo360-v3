/*
  # Disable RLS for Flash Infos - Portal Admin Management

  1. Changes
    - Disable RLS on flash_infos table
    - This table is managed only by portal admins
    - Similar approach to other portal-managed tables

  2. Security
    - Access controlled at application level
    - Only portal admins can access the management interface
    - Users can still view active flash infos through the component
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Users can view active flash infos" ON flash_infos;
DROP POLICY IF EXISTS "Portal admins can manage flash infos" ON flash_infos;

-- Disable RLS for flash_infos
ALTER TABLE flash_infos DISABLE ROW LEVEL SECURITY;

-- Comment for documentation
COMMENT ON TABLE flash_infos IS 'Flash information messages managed by portal admins. RLS disabled as access is controlled at application level through portal authentication.';
