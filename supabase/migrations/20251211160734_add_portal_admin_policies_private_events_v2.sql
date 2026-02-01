/*
  # Add Portal Admin Policies for Private Events V2
  
  1. Security Updates
    - Portal admins can manage all private events
    - Portal admins can view and manage all event registrations
    - Add ability to view participant lists
*/

-- Portal admins can manage all private events
CREATE POLICY "Portal admins can manage all private events"
  ON private_events FOR ALL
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

-- Portal admins can view all registrations
CREATE POLICY "Portal admins can view all registrations"
  ON private_event_registrations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Portal admins can manage all registrations
CREATE POLICY "Portal admins can manage registrations"
  ON private_event_registrations FOR ALL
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
