/*
  # Revert admin documents URLs
  
  1. Changes
    - Revert file URLs back to company-assets bucket
    - This is needed because the physical files are still in company-assets
    
  2. Notes
    - New uploads will go to admin-documents bucket
    - Old files remain in company-assets bucket
    - The download code handles both formats automatically
*/

-- Revert URLs back to company-assets
UPDATE document_templates
SET file_url = REPLACE(file_url, '/admin-documents/', '/company-assets/admin-documents/')
WHERE is_admin_document = true
  AND file_url IS NOT NULL
  AND file_url LIKE '%/admin-documents/%'
  AND file_url NOT LIKE '%/company-assets/%';

-- Log the revert
DO $$
BEGIN
  RAISE NOTICE 'Admin document URLs have been reverted to use company-assets bucket';
END $$;
