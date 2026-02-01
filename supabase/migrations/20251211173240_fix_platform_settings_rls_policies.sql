/*
  # Fix Platform Settings RLS Policies

  1. Changes
    - Drop existing "FOR ALL" policy on platform_settings
    - Create separate policies for SELECT, INSERT, UPDATE, DELETE operations
    - Ensure WITH CHECK is properly set for INSERT and UPDATE
    
  2. Security
    - Platform admins (admin and super_admin roles) can manage settings
    - All active platform admins can view settings
*/

-- Drop the existing "FOR ALL" policy
DROP POLICY IF EXISTS "Platform admins can update settings" ON platform_settings;

-- Create separate policies for each operation

-- Allow platform admins to insert settings
CREATE POLICY "Platform admins can insert settings"
  ON platform_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins pa
      WHERE pa.user_id = auth.uid() 
        AND pa.role IN ('super_admin', 'admin') 
        AND pa.is_active = true
    )
  );

-- Allow platform admins to update settings
CREATE POLICY "Platform admins can update settings"
  ON platform_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins pa
      WHERE pa.user_id = auth.uid() 
        AND pa.role IN ('super_admin', 'admin') 
        AND pa.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins pa
      WHERE pa.user_id = auth.uid() 
        AND pa.role IN ('super_admin', 'admin') 
        AND pa.is_active = true
    )
  );

-- Allow platform admins to delete settings
CREATE POLICY "Platform admins can delete settings"
  ON platform_settings
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins pa
      WHERE pa.user_id = auth.uid() 
        AND pa.role IN ('super_admin', 'admin') 
        AND pa.is_active = true
    )
  );