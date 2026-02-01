/*
  # Fix Company Assets Storage Policies

  1. Changes
    - Drop the restrictive DELETE policy that checks auth.uid() against folder name
    - Create a new DELETE policy that allows users to delete files in their company folder
    - Users can delete files if the folder name matches their company_id

  2. Security
    - Only authenticated users can delete files
    - Users can only delete files in folders matching their company_id
*/

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Users can delete their own company assets" ON storage.objects;

-- Create new policy that allows users to delete files in their company folder
CREATE POLICY "Users can delete company assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'company-assets' 
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text FROM profiles WHERE id = auth.uid()
  )
);
