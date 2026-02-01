/*
  # Create admin_documents Storage Bucket
  
  1. Storage
    - Creates `admin_documents` bucket for storing administrative documents
    - Public access for easy downloading after purchase
    - RLS policies for uploading (portal admins only)
  
  2. Security
    - Portal admins can upload files
    - Anyone can read/download files (since they're purchased documents)
*/

-- Create the admin_documents bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('admin_documents', 'admin_documents', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Portal admins can upload admin documents" ON storage.objects;
DROP POLICY IF EXISTS "Portal admins can update admin documents" ON storage.objects;
DROP POLICY IF EXISTS "Portal admins can delete admin documents" ON storage.objects;
DROP POLICY IF EXISTS "Public can view admin documents" ON storage.objects;

-- Allow portal admins to upload files
CREATE POLICY "Portal admins can upload admin documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'admin_documents' AND
  EXISTS (
    SELECT 1 FROM platform_admin_credentials
    WHERE username = auth.jwt() ->> 'email'
  )
);

-- Allow portal admins to update files
CREATE POLICY "Portal admins can update admin documents"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'admin_documents' AND
  EXISTS (
    SELECT 1 FROM platform_admin_credentials
    WHERE username = auth.jwt() ->> 'email'
  )
);

-- Allow portal admins to delete files
CREATE POLICY "Portal admins can delete admin documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'admin_documents' AND
  EXISTS (
    SELECT 1 FROM platform_admin_credentials
    WHERE username = auth.jwt() ->> 'email'
  )
);

-- Allow public read access (since bucket is public)
CREATE POLICY "Public can view admin documents"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'admin_documents');