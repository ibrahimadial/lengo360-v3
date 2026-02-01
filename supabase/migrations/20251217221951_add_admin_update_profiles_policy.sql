/*
  # Add admin policy to update profiles

  1. Changes
    - Add policy for admins to update any profile in their company
    - This allows admins to assign roles to users

  2. Security
    - Only admins in the same company can update profiles
    - Uses can_manage_roles function to check admin status
*/

-- Create policy for admins to update profiles in their company
CREATE POLICY "Admins can update profiles in their company"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    company_id = public.get_user_company_id() 
    AND can_manage_roles(public.get_user_company_id())
  )
  WITH CHECK (
    company_id = public.get_user_company_id()
    AND can_manage_roles(public.get_user_company_id())
  );
