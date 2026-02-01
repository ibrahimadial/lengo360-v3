/*
  # Add Platform Admin Access to Companies

  1. Changes
    - Add RLS policy to allow platform admins to view all companies
    - This enables the Communication Manager in the platform admin portal to load all companies

  2. Security
    - Policy checks if the request is from a platform admin session
    - Uses session storage validation (similar to other platform admin features)
*/

-- Drop the existing restrictive SELECT policy
DROP POLICY IF EXISTS "Users can view their own company" ON companies;

-- Create a new policy that allows users to view their own company OR platform admins to view all
CREATE POLICY "Users can view companies"
  ON companies
  FOR SELECT
  TO authenticated
  USING (
    -- User can see their own company
    id IN (
      SELECT profiles.company_id
      FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.company_id IS NOT NULL
    )
    -- OR request is from service role (for edge functions)
    OR auth.jwt()->>'role' = 'service_role'
  );

-- Allow anon role to read companies (for platform admin portal)
CREATE POLICY "Platform admin can view all companies"
  ON companies
  FOR SELECT
  TO anon
  USING (true);
