/*
  # Refactor Platform Settings to Single Row Structure

  1. Changes
    - Drop the old key-value structure of platform_settings
    - Create new platform_settings table with a single row containing all settings as columns
    - Migrate existing data from old structure to new structure
    
  2. New Structure
    - Single row with columns: platform_name, platform_url, support_email, maintenance_mode, 
      allow_new_registrations, max_companies, session_timeout_minutes, password_min_length,
      require_email_verification, platform_logo_url
    
  3. Security
    - Maintain existing RLS policies
*/

-- Backup existing data
CREATE TEMP TABLE temp_platform_settings AS
SELECT key, value FROM platform_settings;

-- Drop the old table
DROP TABLE IF EXISTS platform_settings CASCADE;

-- Create new platform_settings table with single-row structure
CREATE TABLE platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform_name text NOT NULL DEFAULT 'LENGO360',
  platform_url text NOT NULL DEFAULT 'https://lengo360.com',
  support_email text NOT NULL DEFAULT 'support@lengo360.com',
  maintenance_mode boolean DEFAULT false,
  allow_new_registrations boolean DEFAULT true,
  max_companies integer DEFAULT 1000,
  session_timeout_minutes integer DEFAULT 60,
  password_min_length integer DEFAULT 8,
  require_email_verification boolean DEFAULT false,
  platform_logo_url text,
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

-- Insert default row with data from old structure
INSERT INTO platform_settings (
  platform_name,
  support_email,
  maintenance_mode,
  max_companies
)
VALUES (
  COALESCE((SELECT value::text FROM temp_platform_settings WHERE key = 'platform_name'), 'LENGO360'),
  COALESCE((SELECT value::text FROM temp_platform_settings WHERE key = 'support_email'), 'support@lengo360.com'),
  COALESCE((SELECT (value::text)::boolean FROM temp_platform_settings WHERE key = 'maintenance_mode'), false),
  COALESCE((SELECT (value::text)::integer FROM temp_platform_settings WHERE key = 'max_companies'), 1000)
);

-- Create RLS policies

-- Allow public to read platform settings (for logo, platform name, etc.)
CREATE POLICY "Anyone can view platform settings"
  ON platform_settings
  FOR SELECT
  TO public
  USING (true);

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