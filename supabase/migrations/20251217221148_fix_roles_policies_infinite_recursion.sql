/*
  # Fix infinite recursion in roles policies

  1. Changes
    - Create a helper function to check if user can manage roles
    - Replace recursive policies with function-based policies
    - Avoid querying roles table within roles policies

  2. Security
    - Maintains security while avoiding recursion
    - Allows initial setup and admin management
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users without role or admins can create roles" ON roles;
DROP POLICY IF EXISTS "Users without role or admins can update roles" ON roles;
DROP POLICY IF EXISTS "Users without role or admins can delete roles" ON roles;

-- Create helper function to check if user can manage roles
CREATE OR REPLACE FUNCTION can_manage_roles(target_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_profile RECORD;
  user_role RECORD;
BEGIN
  -- Get user's profile
  SELECT * INTO user_profile
  FROM profiles
  WHERE id = auth.uid()
  LIMIT 1;

  -- User must be in the same company
  IF user_profile.company_id != target_company_id THEN
    RETURN false;
  END IF;

  -- If user has no role assigned, allow (initial setup)
  IF user_profile.role_id IS NULL THEN
    RETURN true;
  END IF;

  -- Check if user has an admin role
  SELECT * INTO user_role
  FROM roles
  WHERE id = user_profile.role_id
  LIMIT 1;

  IF user_role.is_admin = true THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- Create new policies using the helper function
CREATE POLICY "Users can create roles in their company"
  ON roles FOR INSERT
  TO authenticated
  WITH CHECK (can_manage_roles(company_id));

CREATE POLICY "Users can update roles in their company"
  ON roles FOR UPDATE
  TO authenticated
  USING (can_manage_roles(company_id))
  WITH CHECK (can_manage_roles(company_id));

CREATE POLICY "Users can delete roles in their company"
  ON roles FOR DELETE
  TO authenticated
  USING (can_manage_roles(company_id));
