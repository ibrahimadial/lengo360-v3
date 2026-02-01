/*
  # Add write policies for role_permissions

  1. Changes
    - Add INSERT policy for role_permissions
    - Add UPDATE policy for role_permissions
    - Add DELETE policy for role_permissions
  
  2. Security
    - Only users from the same company can manage role permissions
    - Permissions are validated through the roles table
*/

-- Allow INSERT for users managing their company roles
CREATE POLICY "Users can insert permissions for their company roles"
  ON role_permissions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    role_id IN (
      SELECT r.id
      FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      WHERE p.id = auth.uid()
    )
  );

-- Allow UPDATE for users managing their company roles
CREATE POLICY "Users can update permissions for their company roles"
  ON role_permissions
  FOR UPDATE
  TO authenticated
  USING (
    role_id IN (
      SELECT r.id
      FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      WHERE p.id = auth.uid()
    )
  )
  WITH CHECK (
    role_id IN (
      SELECT r.id
      FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      WHERE p.id = auth.uid()
    )
  );

-- Allow DELETE for users managing their company roles
CREATE POLICY "Users can delete permissions for their company roles"
  ON role_permissions
  FOR DELETE
  TO authenticated
  USING (
    role_id IN (
      SELECT r.id
      FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      WHERE p.id = auth.uid()
    )
  );
