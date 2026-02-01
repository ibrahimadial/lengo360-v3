/*
  # Fix Company Update Policy

  1. Changes
    - Update the company UPDATE policy to include WITH CHECK clause
    - This ensures proper RLS enforcement during updates
    
  2. Security
    - Users can only update their own company
    - Both USING and WITH CHECK clauses are now properly set
*/

-- Drop and recreate the update policy with proper WITH CHECK
DROP POLICY IF EXISTS "Users can update their own company" ON companies;

CREATE POLICY "Users can update their own company"
  ON companies
  FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  );