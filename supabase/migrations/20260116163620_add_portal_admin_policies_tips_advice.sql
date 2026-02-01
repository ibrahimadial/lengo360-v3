/*
  # Add portal admin policies for tips_advice

  1. Policies
    - Allow portal admins to insert, update, and delete tips_advice
    - Maintain existing policy for public read access

  2. Security
    - Portal admins identified via platform_admins table
*/

-- Drop existing restrictive policies if any
DROP POLICY IF EXISTS "Portal admins can manage tips" ON tips_advice;

-- Allow portal admins to insert tips
CREATE POLICY "Portal admins can insert tips"
  ON tips_advice FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE id = (current_setting('request.jwt.claims', true)::json->>'sub')::uuid
    )
  );

-- Allow portal admins to update tips
CREATE POLICY "Portal admins can update tips"
  ON tips_advice FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE id = (current_setting('request.jwt.claims', true)::json->>'sub')::uuid
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE id = (current_setting('request.jwt.claims', true)::json->>'sub')::uuid
    )
  );

-- Allow portal admins to delete tips
CREATE POLICY "Portal admins can delete tips"
  ON tips_advice FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE id = (current_setting('request.jwt.claims', true)::json->>'sub')::uuid
    )
  );
