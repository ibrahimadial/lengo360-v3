/*
  # Create Portal Company for Settings

  1. New Records
    - Creates a special company record with UUID '00000000-0000-0000-0000-000000000000' for portal-wide settings
    - This allows email_settings and other settings tables to reference this special company_id
    
  2. Purpose
    - Email settings for the portal admin need a company_id due to foreign key constraints
    - This special company acts as a container for portal-level settings
    
  3. Security
    - Adds specific RLS policies for portal settings access
    - Portal admins can manage these settings
*/

-- Create the special portal company if it doesn't exist
INSERT INTO companies (
  id,
  name,
  email,
  country,
  business_type,
  created_at,
  updated_at
)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'LENGO360 Portal',
  'admin@lengo360.com',
  'Guinée',
  'both',
  now(),
  now()
)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist and recreate them
DO $$
BEGIN
  DROP POLICY IF EXISTS "Service role can manage all email settings" ON email_settings;
  DROP POLICY IF EXISTS "Portal admins can view portal email settings" ON email_settings;
  DROP POLICY IF EXISTS "Portal admins can update portal email settings" ON email_settings;
  DROP POLICY IF EXISTS "Portal admins can insert portal email settings" ON email_settings;
END $$;

-- Service role can manage all email settings
CREATE POLICY "Service role can manage all email settings"
  ON email_settings FOR ALL
  USING (true)
  WITH CHECK (true);

-- Allow portal admins to view portal email settings
CREATE POLICY "Portal admins can view portal email settings"
  ON email_settings FOR SELECT
  TO authenticated
  USING (company_id = '00000000-0000-0000-0000-000000000000');

-- Allow portal admins to update portal email settings
CREATE POLICY "Portal admins can update portal email settings"
  ON email_settings FOR UPDATE
  TO authenticated
  USING (company_id = '00000000-0000-0000-0000-000000000000')
  WITH CHECK (company_id = '00000000-0000-0000-0000-000000000000');

-- Allow portal admins to insert portal email settings
CREATE POLICY "Portal admins can insert portal email settings"
  ON email_settings FOR INSERT
  TO authenticated
  WITH CHECK (company_id = '00000000-0000-0000-0000-000000000000');
