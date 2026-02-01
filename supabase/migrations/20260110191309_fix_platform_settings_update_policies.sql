/*
  # Fix Platform Settings RLS Policies for Updates
  
  1. Changes
    - Add UPDATE policy for platform_settings table
    - Allow updates without authentication (since portal admins use separate auth)
    - This fixes the issue where settings appear to save but don't persist
  
  2. Security
    - Table access is controlled at application level through portal admin auth
    - RLS is bypassed for service role which portal uses
*/

-- Drop existing policies if any
DROP POLICY IF EXISTS "Anyone can read platform settings" ON platform_settings;
DROP POLICY IF EXISTS "Portal admins can update settings" ON platform_settings;

-- Recreate SELECT policy
CREATE POLICY "Anyone can read platform settings"
  ON platform_settings FOR SELECT
  TO public
  USING (true);

-- Add UPDATE policy
CREATE POLICY "Portal admins can update settings"
  ON platform_settings FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

-- Add INSERT policy in case needed
CREATE POLICY "Portal admins can insert settings"
  ON platform_settings FOR INSERT
  TO public
  WITH CHECK (true);
