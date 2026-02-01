/*
  # Create Flash Info System

  1. New Tables
    - `flash_infos`
      - `id` (uuid, primary key)
      - `title` (text) - Title of the flash info
      - `message` (text) - Message content
      - `type` (text) - Type: info, success, warning, error
      - `is_active` (boolean) - Whether the flash info is active
      - `start_date` (timestamptz) - Start date for display
      - `end_date` (timestamptz) - End date for display
      - `created_by` (uuid) - Portal admin who created it
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `flash_infos` table
    - Allow authenticated users to read active flash infos
    - Allow portal admins to manage flash infos
*/

-- Create flash_infos table
CREATE TABLE IF NOT EXISTS flash_infos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  is_active boolean DEFAULT true,
  start_date timestamptz DEFAULT now(),
  end_date timestamptz,
  created_by uuid REFERENCES platform_admins(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE flash_infos ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to read active flash infos
CREATE POLICY "Users can view active flash infos"
  ON flash_infos
  FOR SELECT
  TO authenticated
  USING (
    is_active = true
    AND start_date <= now()
    AND (end_date IS NULL OR end_date >= now())
  );

-- Policy for portal admins to view all flash infos
CREATE POLICY "Portal admins can view all flash infos"
  ON flash_infos
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Policy for portal admins to insert flash infos
CREATE POLICY "Portal admins can insert flash infos"
  ON flash_infos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Policy for portal admins to update flash infos
CREATE POLICY "Portal admins can update flash infos"
  ON flash_infos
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

-- Policy for portal admins to delete flash infos
CREATE POLICY "Portal admins can delete flash infos"
  ON flash_infos
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_flash_infos_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_flash_infos_updated_at
  BEFORE UPDATE ON flash_infos
  FOR EACH ROW
  EXECUTE FUNCTION update_flash_infos_updated_at();

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE flash_infos;

-- Create index for better performance
CREATE INDEX idx_flash_infos_active ON flash_infos(is_active, start_date, end_date) WHERE is_active = true;
