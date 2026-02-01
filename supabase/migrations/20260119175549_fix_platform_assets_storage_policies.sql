/*
  # Fix Platform Assets Storage Policies
  
  1. Changes
    - Add permissive policies for platform-assets bucket
    - Allow public read access (bucket is public)
    - Allow all operations for authenticated users (portal admins)
    - Allow service role to manage files
    
  2. Security
    - Read access is public (logos, favicons are public assets)
    - Write/update/delete requires authentication
    - Application-level security controls who can access the upload UI
*/

-- Drop existing policies if any
DROP POLICY IF EXISTS "Public read access for platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can upload platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can update platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can delete platform assets" ON storage.objects;

-- Allow public read access to platform-assets
CREATE POLICY "Public read access for platform assets"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'platform-assets');

-- Allow authenticated users to insert files
CREATE POLICY "Authenticated can upload platform assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'platform-assets');

-- Allow authenticated users to update files
CREATE POLICY "Authenticated can update platform assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'platform-assets')
WITH CHECK (bucket_id = 'platform-assets');

-- Allow authenticated users to delete files
CREATE POLICY "Authenticated can delete platform assets"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'platform-assets');
