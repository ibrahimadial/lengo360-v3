/*
  # Fix Lengo Pay Settings RLS

  1. Changes
    - Re-enable RLS on lengo_pay_settings table
    - Add policies for portal admins to manage settings
    - Allow service role full access

  2. Security
    - Portal admins can view and update settings
    - Regular users cannot access
*/

-- Re-enable RLS
ALTER TABLE lengo_pay_settings ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist
DROP POLICY IF EXISTS "Portal admins can view lengo pay settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "Portal admins can update lengo pay settings" ON lengo_pay_settings;
DROP POLICY IF EXISTS "Portal admins can insert lengo pay settings" ON lengo_pay_settings;

-- Allow portal admins to view
CREATE POLICY "Portal admins can view lengo pay settings"
  ON lengo_pay_settings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Allow portal admins to update
CREATE POLICY "Portal admins can update lengo pay settings"
  ON lengo_pay_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Allow portal admins to insert (if no record exists)
CREATE POLICY "Portal admins can insert lengo pay settings"
  ON lengo_pay_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );
