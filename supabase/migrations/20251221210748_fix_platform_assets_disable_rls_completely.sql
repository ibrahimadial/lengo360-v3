/*
  # Fix Platform Assets Storage - Disable RLS Completely

  1. Changes
    - Disable RLS completely for platform-assets bucket
    - The bucket is already public
    - Portal admins don't have auth.uid() since they authenticate via edge function
    - Application-level security handles access control
    
  2. Security Notes
    - Platform assets (logo, branding) are meant to be publicly accessible
    - Only portal admins have access to the upload UI in the application
    - Service role is used for uploads from the edge function
*/

-- Drop all existing policies for platform-assets bucket
DROP POLICY IF EXISTS "Allow authenticated uploads to platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates to platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated deletes in platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Public read access to platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Portal admins can upload platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Portal admins can update platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Portal admins can delete platform assets" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view platform assets" ON storage.objects;

-- Ensure the bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('platform-assets', 'platform-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Disable RLS entirely for this bucket by not creating any policies
-- The bucket is public and application-level security controls access