/*
  # Add policy to view company users

  1. Changes
    - Add SELECT policy to allow users to view other users from their company
    - This enables the user management interface to display all company users
  
  2. Security
    - Users can only view profiles from their own company
    - Checked via company_id match with authenticated user's company
*/

-- Add policy to allow users to view other users from their company
CREATE POLICY "Users can view profiles from their company"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  );
