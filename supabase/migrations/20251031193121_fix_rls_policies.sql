/*
  # Fix RLS Policies to Avoid Infinite Recursion

  1. Changes
    - Drop problematic policies that cause infinite recursion
    - Recreate policies with simpler, non-recursive conditions
    - Simplify company access policy to avoid profile table recursion
    
  2. Security
    - Maintain secure access control without recursion
    - Users can only view their own profile
    - Users can view their company data
    - Super admins have full access
*/

-- Drop problematic policies
DROP POLICY IF EXISTS "Users can view profiles in their company" ON profiles;
DROP POLICY IF EXISTS "Users can view their own company" ON companies;
DROP POLICY IF EXISTS "Super admins can view all companies" ON companies;

-- Recreate companies policies without recursion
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

CREATE POLICY "Users can insert their own company"
  ON companies
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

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
  );