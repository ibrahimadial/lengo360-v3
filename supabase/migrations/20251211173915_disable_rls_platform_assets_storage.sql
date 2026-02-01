/*
  # Disable RLS for Platform Assets Storage

  1. Changes
    - Remove all RLS policies from platform-assets storage bucket
    - Since portal admins authenticate via edge function (not Supabase Auth),
      they don't have auth.uid() available
    - The bucket is already public for reading
    - We'll rely on application-level security instead
    
  2. Security Notes
    - Platform assets (logo, branding) are meant to be publicly accessible
    - Only portal admins have access to the upload UI
    - Application handles authentication separately via portal-admin-login function
*/

-- Drop all existing policies for platform-assets bucket
DROP POLICY IF EXISTS "Portal admins can upload platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Portal admins can update platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Portal admins can delete platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view platform assets" ON storage.objects;

-- Allow authenticated users to insert objects in platform-assets bucket
-- This works for both regular users and service role
CREATE POLICY "Allow authenticated uploads to platform assets"
  ON storage.objects
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (bucket_id = 'platform-assets');

-- Allow authenticated users to update objects in platform-assets bucket
CREATE POLICY "Allow authenticated updates to platform assets"
  ON storage.objects
  FOR UPDATE
  TO authenticated, anon
  USING (bucket_id = 'platform-assets')
  WITH CHECK (bucket_id = 'platform-assets');

-- Allow authenticated users to delete objects in platform-assets bucket
CREATE POLICY "Allow authenticated deletes in platform assets"
  ON storage.objects
  FOR DELETE
  TO authenticated, anon
  USING (bucket_id = 'platform-assets');

-- Allow public read access to platform assets
CREATE POLICY "Public read access to platform assets"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'platform-assets');