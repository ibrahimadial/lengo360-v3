/*
  # Fix Antivirus Settings Update Policies

  1. Changes
    - Add UPDATE policy for portal admins to modify antivirus settings
    - Add INSERT policy for portal admins if needed
    - Ensure portal admins can activate/deactivate providers

  2. Security
    - Only portal admins can update antivirus settings
    - All authenticated users can read settings
*/

-- Drop existing policies if any
DROP POLICY IF EXISTS "Portal admins can update antivirus settings" ON antivirus_settings;
DROP POLICY IF EXISTS "Portal admins can insert antivirus settings" ON antivirus_settings;
DROP POLICY IF EXISTS "Portal admins can delete antivirus settings" ON antivirus_settings;

-- Allow portal admins to update antivirus settings
CREATE POLICY "Portal admins can update antivirus settings"
ON antivirus_settings
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM platform_admins
    WHERE platform_admins.email = (SELECT email FROM auth.users WHERE id = auth.uid())
    AND platform_admins.is_active = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM platform_admins
    WHERE platform_admins.email = (SELECT email FROM auth.users WHERE id = auth.uid())
    AND platform_admins.is_active = true
  )
);

-- Allow portal admins to insert antivirus settings
CREATE POLICY "Portal admins can insert antivirus settings"
ON antivirus_settings
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM platform_admins
    WHERE platform_admins.email = (SELECT email FROM auth.users WHERE id = auth.uid())
    AND platform_admins.is_active = true
  )
);

-- Allow portal admins to delete antivirus settings (if needed for cleanup)
CREATE POLICY "Portal admins can delete antivirus settings"
ON antivirus_settings
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM platform_admins
    WHERE platform_admins.email = (SELECT email FROM auth.users WHERE id = auth.uid())
    AND platform_admins.is_active = true
  )
);

-- Add comment
COMMENT ON POLICY "Portal admins can update antivirus settings" ON antivirus_settings IS 'Allow portal admins to activate/deactivate providers and update configuration';
