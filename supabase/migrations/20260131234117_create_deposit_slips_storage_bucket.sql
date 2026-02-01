/*
  # Create Deposit Slips Storage Bucket

  1. Storage
    - Creates `deposit-slips` bucket for storing deposit slip images
    - Configures public access for viewing images
    - Sets appropriate file size limits

  2. Security
    - Allows authenticated users to upload to their company folder
    - Allows authenticated users to view their company's deposit slip images
    - Allows authenticated users to delete their company's deposit slip images
*/

-- Create the deposit-slips storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'deposit-slips',
  'deposit-slips',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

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

-- Allow public access to view deposit slip images (since bucket is public)
CREATE POLICY "Public can view deposit slips"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'deposit-slips');