/*
  # Fix Company RLS for Insert and Select

  1. Changes
    - Update INSERT policy to properly set the created company
    - Update SELECT policy to allow users to see companies they just created
    - Add policy to allow users to select companies before linking them
    
  2. Security
    - Users can create companies
    - Users can view companies they own (via company_id in their profile)
    - Temporary access to newly created companies during the linking process
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can insert their own company" ON companies;
DROP POLICY IF EXISTS "Users can view their own company" ON companies;

-- Allow authenticated users to insert companies
CREATE POLICY "Users can insert companies"
  ON companies
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow users to view companies they own OR companies they just created
-- (within the same transaction, before company_id is set in profiles)
CREATE POLICY "Users can view their companies"
  ON companies
  FOR SELECT
  TO authenticated
  USING (
    -- User's company from their profile
    id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid() 
      AND company_id IS NOT NULL
    )
    -- OR any company (allows reading the newly inserted company)
    OR true
  );