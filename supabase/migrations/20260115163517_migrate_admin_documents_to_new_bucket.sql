/*
  # Migrate admin documents to new bucket
  
  1. Changes
    - Update file URLs for admin documents to use the new admin-documents bucket
    - Replace old company-assets URLs with admin-documents URLs
    
  2. Notes
    - This fixes existing documents that were uploaded to the wrong bucket
    - Files will need to be manually re-uploaded through the admin interface
*/

-- Update file URLs to point to the correct bucket
UPDATE document_templates
SET file_url = REPLACE(file_url, '/company-assets/admin-documents/', '/admin-documents/')
WHERE is_admin_document = true
  AND file_url IS NOT NULL
  AND file_url LIKE '%/company-assets/admin-documents/%';

-- Log the migration
DO $$
BEGIN
  RAISE NOTICE 'Admin document URLs have been updated to use the admin-documents bucket';
END $$;
