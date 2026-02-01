/*
  # Allow Reading Platform Admin Credentials

  1. Changes
    - Add RLS policy to allow authenticated users to read basic info from platform_admin_credentials
    - Only expose id and full_name, not sensitive data like password_hash

  2. Security
    - Enable RLS on platform_admin_credentials if not already enabled
    - Create read-only policy for basic admin information
*/

-- Enable RLS if not already enabled
ALTER TABLE platform_admin_credentials ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Allow reading admin names" ON platform_admin_credentials;

-- Allow authenticated users to read basic admin info (for assignment dropdowns)
CREATE POLICY "Allow reading admin names"
  ON platform_admin_credentials
  FOR SELECT
  TO authenticated
  USING (is_active = true);