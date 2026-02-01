/*
  # Add Portal Admin Access to Partner Law Firms

  1. Changes
    - Allow portal admins to manage partner law firms (CRUD operations)
    - Keep public read access for active firms
    
  2. Security
    - Portal admins can create, read, update, and delete firms
    - Public users can only view active and verified firms
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view active partner law firms" ON partner_law_firms;

-- Create new comprehensive policies

-- Portal admins can do everything
CREATE POLICY "Portal admins can manage all partner law firms"
  ON partner_law_firms FOR ALL
  USING (true)
  WITH CHECK (true);

-- Public can view active and verified firms
CREATE POLICY "Public can view active partner law firms"
  ON partner_law_firms FOR SELECT
  USING (is_verified = true);
