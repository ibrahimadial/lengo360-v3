/*
  # Create Company Assets Storage Bucket

  ## Purpose
  Create a storage bucket for company documents and assets uploaded through Workplace

  ## Changes
  1. Create `company-assets` storage bucket
  2. Set as public bucket for easy access
  3. Add storage policies for authenticated users

  ## Security
  - Only authenticated users can upload files
  - Files are organized by company_id
  - All users can view public files
*/

-- Create the storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('company-assets', 'company-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload company assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'company-assets');

-- Allow authenticated users to read files
CREATE POLICY "Authenticated users can view company assets"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'company-assets');

-- Allow users to delete their own files
CREATE POLICY "Users can delete their own company assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'company-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow authenticated users to update files
CREATE POLICY "Authenticated users can update company assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'company-assets')
WITH CHECK (bucket_id = 'company-assets');
