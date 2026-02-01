/*
  # Fix Company Select Policy

  1. Changes
    - Revert the overly permissive policy
    - Keep it simple: users can only view their own company
    
  2. Security
    - Users can only view the company linked to their profile
*/

-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Users can view their companies" ON companies;

-- Recreate a proper restrictive policy
CREATE POLICY "Users can view their own company"
  ON companies
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid() 
      AND company_id IS NOT NULL
    )
  );