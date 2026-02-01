/*
  # Fix Deposit Slips Bucket Public Access

  1. Changes
    - Update existing deposit-slips bucket to make it public
    - Add proper file size limit and MIME type restrictions
    - Ensure public access for viewing images

  2. Security
    - Keep existing RLS policies for upload/delete
    - Allow public read access for viewing images
*/

-- Update the bucket to be public and set proper limits
UPDATE storage.buckets
SET 
  public = true,
  file_size_limit = 5242880, -- 5MB
  allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
WHERE id = 'deposit-slips';

-- Drop existing policies if they exist to recreate them
DROP POLICY IF EXISTS "Users can upload deposit slips for their company" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their company deposit slips" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their company deposit slips" ON storage.objects;
DROP POLICY IF EXISTS "Public can view deposit slips" ON storage.objects;

-- Allow authenticated users to upload deposit slip images to their company folder
CREATE POLICY "Users can upload deposit slips for their company"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'deposit-slips' AND
  (storage.foldername(name))[1] IN (
    SELECT company_id::text
    FROM profiles
    WHERE id = auth.uid()
  )
);

-- Allow authenticated users to view their company's deposit slip images
CREATE POLICY "Users can view their company deposit slips"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'deposit-slips' AND
  (storage.foldername(name))[1] IN (
    SELECT company_id::text
    FROM profiles
    WHERE id = auth.uid()
  )
);

-- Allow authenticated users to delete their company's deposit slip images
CREATE POLICY "Users can delete their company deposit slips"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'deposit-slips' AND
  (storage.foldername(name))[1] IN (
    SELECT company_id::text
    FROM profiles
    WHERE id = auth.uid()
  )
);

-- Allow public access to view deposit slip images (since bucket is now public)
CREATE POLICY "Public can view deposit slips"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'deposit-slips');