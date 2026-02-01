/*
  # Add Portal Admin SELECT Policy for All Private Events
  
  1. Changes
    - Add a SELECT policy that allows portal admins to view ALL private events (active and inactive)
    - This is necessary because UPDATE requires the row to be visible via a SELECT policy first
  
  2. Security
    - Portal admins can now view all events to manage them
    - Regular users can still only view active events
*/

-- Add SELECT policy for portal admins to see ALL events (not just active ones)
CREATE POLICY "Portal admins can view all private events"
  ON private_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid() AND is_active = true
    )
  );
