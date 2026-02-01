/*
  # Fix Private Events Update Policy for Portal Admins
  
  1. Changes
    - Drop the generic "FOR ALL" policy which doesn't work properly for UPDATE
    - Create specific policies for INSERT, UPDATE, and DELETE operations
    - Keep the SELECT policy as is
  
  2. Security
    - Portal admins can now properly INSERT, UPDATE, and DELETE private events
    - Fixes the issue where updates returned empty results
*/

-- Drop the problematic "FOR ALL" policy
DROP POLICY IF EXISTS "Portal admins can manage all private events" ON private_events;

-- Create specific INSERT policy for portal admins
CREATE POLICY "Portal admins can insert private events"
  ON private_events FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Create specific UPDATE policy for portal admins
CREATE POLICY "Portal admins can update private events"
  ON private_events FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid() AND is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Create specific DELETE policy for portal admins
CREATE POLICY "Portal admins can delete private events"
  ON private_events FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid() AND is_active = true
    )
  );
