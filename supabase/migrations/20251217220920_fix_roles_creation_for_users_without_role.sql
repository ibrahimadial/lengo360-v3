/*
  # Fix role creation for users without assigned roles

  1. Changes
    - Drop existing "Admin users can create roles" policy
    - Create new policy that allows:
      - Users with admin role to create roles
      - Users without any assigned role to create roles (for initial setup)
    - Drop and recreate similar policies for UPDATE and DELETE operations

  2. Security
    - Maintains security by ensuring only authorized users can manage roles
    - Allows initial role creation for new companies
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Admin users can create roles" ON roles;
DROP POLICY IF EXISTS "Admin users can update roles" ON roles;
DROP POLICY IF EXISTS "Admin users can delete roles" ON roles;

-- Create new INSERT policy allowing users without role OR admin users
CREATE POLICY "Users without role or admins can create roles"
  ON roles FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id
      FROM profiles
      WHERE id = auth.uid()
    )
    AND (
      -- User has no role assigned yet (initial setup)
      NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role_id IS NOT NULL
      )
      OR
      -- User has an admin role
      company_id IN (
        SELECT p.company_id
        FROM profiles p
        JOIN roles r ON p.role_id = r.id
        WHERE p.id = auth.uid() AND r.is_admin = true
      )
    )
  );

-- Create new UPDATE policy
CREATE POLICY "Users without role or admins can update roles"
  ON roles FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id
      FROM profiles
      WHERE id = auth.uid()
    )
    AND (
      NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role_id IS NOT NULL
      )
      OR
      company_id IN (
        SELECT p.company_id
        FROM profiles p
        JOIN roles r ON p.role_id = r.id
        WHERE p.id = auth.uid() AND r.is_admin = true
      )
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id
      FROM profiles
      WHERE id = auth.uid()
    )
    AND (
      NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role_id IS NOT NULL
      )
      OR
      company_id IN (
        SELECT p.company_id
        FROM profiles p
        JOIN roles r ON p.role_id = r.id
        WHERE p.id = auth.uid() AND r.is_admin = true
      )
    )
  );

-- Create new DELETE policy
CREATE POLICY "Users without role or admins can delete roles"
  ON roles FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id
      FROM profiles
      WHERE id = auth.uid()
    )
    AND (
      NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role_id IS NOT NULL
      )
      OR
      company_id IN (
        SELECT p.company_id
        FROM profiles p
        JOIN roles r ON p.role_id = r.id
        WHERE p.id = auth.uid() AND r.is_admin = true
      )
    )
  );
