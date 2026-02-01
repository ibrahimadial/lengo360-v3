/*
  # Fix company insert RLS policy

  1. Changes
    - Drop existing restrictive INSERT policy
    - Create new explicit INSERT policy for authenticated users
    - Allow any authenticated user to create a company during registration

  2. Security
    - Only authenticated users can create companies
    - No additional restrictions during creation (needed for registration flow)
*/

-- Drop the existing INSERT policy
DROP POLICY IF EXISTS "Users can insert companies" ON companies;

-- Create a new explicit INSERT policy that allows authenticated users to create companies
CREATE POLICY "Authenticated users can create companies"
  ON companies
  FOR INSERT
  TO authenticated
  WITH CHECK (true);
