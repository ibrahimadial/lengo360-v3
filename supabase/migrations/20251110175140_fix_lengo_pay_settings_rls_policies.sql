/*
  # Fix RLS Policies for Lengo Pay Settings
  
  1. Changes
    - Drop existing overly permissive policies
    - Create new policies that check for platform admin status
    - Only active platform admins can view, insert, and update Lengo Pay settings
  
  2. Security
    - Restricts access to platform administrators only
    - Verifies admin is active (is_active = true)
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can view lengo pay settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "Authenticated users can insert lengo pay settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "Authenticated users can update lengo pay settings" ON lengo_pay_settings;

-- Create new policies for platform admins only
CREATE POLICY "Platform admins can view lengo pay settings"
  ON lengo_pay_settings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Platform admins can insert lengo pay settings"
  ON lengo_pay_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Platform admins can update lengo pay settings"
  ON lengo_pay_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );
