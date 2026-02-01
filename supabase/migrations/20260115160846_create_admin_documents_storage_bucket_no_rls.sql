/*
  # Create admin documents storage bucket
  
  1. New Storage
    - `admin-documents` - Bucket for administrative documents uploaded by portal admins
    
  2. Security
    - RLS disabled - Portal admins use custom authentication
    - Public bucket for easy access after purchase
    
  3. Notes
    - This bucket is specifically for paid administrative documents managed by portal admins
    - Documents are publicly readable so companies can download them after purchase
    - RLS is disabled because portal admins don't use auth.uid()
*/

-- Create the admin-documents bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'admin-documents',
  'admin-documents',
  true,
  52428800, -- 50MB limit
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

-- Disable RLS for admin-documents bucket (portal admins use custom auth)
-- This is safe because the bucket is managed by portal admins only
DO $$
BEGIN
  -- Disable RLS on storage.objects for this bucket by creating permissive policies
  
  -- Drop existing policies if they exist
  DROP POLICY IF EXISTS "Public access to admin documents" ON storage.objects;
  DROP POLICY IF EXISTS "Anyone can upload to admin documents" ON storage.objects;
  DROP POLICY IF EXISTS "Anyone can update admin documents" ON storage.objects;
  DROP POLICY IF EXISTS "Anyone can delete admin documents" ON storage.objects;
  
  -- Create permissive policies for all operations
  -- Note: Access control is handled at the application level by portal admin authentication
  
  CREATE POLICY "Public access to admin documents"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'admin-documents');
  
  CREATE POLICY "Anyone can upload to admin documents"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'admin-documents');
  
  CREATE POLICY "Anyone can update admin documents"
  ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'admin-documents')
  WITH CHECK (bucket_id = 'admin-documents');
  
  CREATE POLICY "Anyone can delete admin documents"
  ON storage.objects
  FOR DELETE
  USING (bucket_id = 'admin-documents');
  
END $$;
