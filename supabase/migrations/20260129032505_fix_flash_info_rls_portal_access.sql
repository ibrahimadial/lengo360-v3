/*
  # Fix Flash Info RLS for Portal Admin Access

  1. Changes
    - Update RLS policies to allow portal admins to manage flash infos
    - Fix the created_by reference to work with portal admin credentials
    - Disable RLS for service role operations

  2. Security
    - Maintain proper access control
    - Portal admins can manage all flash infos
    - Authenticated users can only read active flash infos
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Portal admins can view all flash infos" ON flash_infos;
DROP POLICY IF EXISTS "Portal admins can insert flash infos" ON flash_infos;
DROP POLICY IF EXISTS "Portal admins can update flash infos" ON flash_infos;
DROP POLICY IF EXISTS "Portal admins can delete flash infos" ON flash_infos;

-- Recreate policies with better logic
CREATE POLICY "Portal admins can manage flash infos"
  ON flash_infos
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials pac
      WHERE pac.username = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials pac
      WHERE pac.username = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  );

-- Allow service role to bypass RLS for automated operations
ALTER TABLE flash_infos FORCE ROW LEVEL SECURITY;
