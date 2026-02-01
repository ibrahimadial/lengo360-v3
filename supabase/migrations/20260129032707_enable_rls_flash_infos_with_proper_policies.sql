/*
  # Enable RLS for Flash Infos with Proper Policies

  1. Changes
    - Re-enable RLS on flash_infos table
    - Allow all authenticated users to read active flash infos
    - Allow portal admins (via service role or admin check) to manage flash infos

  2. Security
    - Public read access for active flash infos
    - Write access only for portal admins
*/

-- Re-enable RLS
ALTER TABLE flash_infos ENABLE ROW LEVEL SECURITY;

-- Policy for all authenticated users to read active flash infos
CREATE POLICY "Anyone can view active flash infos"
  ON flash_infos
  FOR SELECT
  TO authenticated
  USING (
    is_active = true
    AND start_date <= now()
    AND (end_date IS NULL OR end_date >= now())
  );

-- Policy for portal admins to view all flash infos (for management)
CREATE POLICY "Portal admins can view all flash infos"
  ON flash_infos
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials pac
      WHERE pac.username = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  );

-- Policy for portal admins to insert flash infos
CREATE POLICY "Portal admins can insert flash infos"
  ON flash_infos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials pac
      WHERE pac.username = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  );

-- Policy for portal admins to update flash infos
CREATE POLICY "Portal admins can update flash infos"
  ON flash_infos
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials pac
      WHERE pac.username = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials pac
      WHERE pac.username = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  );

-- Policy for portal admins to delete flash infos
CREATE POLICY "Portal admins can delete flash infos"
  ON flash_infos
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials pac
      WHERE pac.username = (
        SELECT email FROM auth.users WHERE id = auth.uid()
      )
    )
  );
