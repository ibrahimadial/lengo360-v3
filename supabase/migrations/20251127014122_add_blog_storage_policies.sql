/*
  # Add Blog Image Upload Policies

  ## Purpose
  Allow platform admins to upload blog images to company-assets bucket

  ## Changes
  1. Add policy to allow any authenticated user to upload to blog/ folder
  2. Simplify upload policy for blog images specifically

  ## Security
  - Authenticated users can upload to blog/ folder
  - Files in blog/ folder are publicly accessible
*/

-- Drop existing restrictive policy if needed and create a simpler one for blog uploads
DROP POLICY IF EXISTS "Anyone can upload to blog folder" ON storage.objects;

CREATE POLICY "Anyone can upload to blog folder"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'company-assets' 
  AND (storage.foldername(name))[1] = 'blog'
);

-- Ensure anyone can view blog images (they're public)
DROP POLICY IF EXISTS "Public can view blog images" ON storage.objects;

CREATE POLICY "Public can view blog images"
ON storage.objects
FOR SELECT
TO public
USING (
  bucket_id = 'company-assets' 
  AND (storage.foldername(name))[1] = 'blog'
);
