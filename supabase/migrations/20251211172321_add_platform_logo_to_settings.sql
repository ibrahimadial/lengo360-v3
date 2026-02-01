/*
  # Add Platform Logo to Platform Settings

  1. Changes
    - Add `platform_logo_url` column to `platform_settings` table to store the URL of the platform logo
  
  2. Storage
    - Create `platform-assets` storage bucket for platform-level assets (logo, branding, etc.)
    - Add policies to allow portal admins to upload and read platform assets
    
  3. Security
    - Only portal admins can upload/update platform assets
    - Platform assets are publicly readable for display purposes
*/

-- Add platform_logo_url column to platform_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'platform_logo_url'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN platform_logo_url text;
  END IF;
END $$;

-- Create platform-assets storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('platform-assets', 'platform-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist
DO $$
BEGIN
  DROP POLICY IF EXISTS "Portal admins can upload platform assets" ON storage.objects;
  DROP POLICY IF EXISTS "Portal admins can update platform assets" ON storage.objects;
  DROP POLICY IF EXISTS "Portal admins can delete platform assets" ON storage.objects;
  DROP POLICY IF EXISTS "Anyone can view platform assets" ON storage.objects;
END $$;

-- Allow portal admins to upload platform assets
CREATE POLICY "Portal admins can upload platform assets"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'platform-assets' AND
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Allow portal admins to update platform assets
CREATE POLICY "Portal admins can update platform assets"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'platform-assets' AND
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    bucket_id = 'platform-assets' AND
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Allow portal admins to delete platform assets
CREATE POLICY "Portal admins can delete platform assets"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'platform-assets' AND
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Allow everyone to view platform assets (for public display)
CREATE POLICY "Anyone can view platform assets"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'platform-assets');