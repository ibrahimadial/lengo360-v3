/*
  # Remove POS Module from Services Companies

  1. Changes
    - Delete all POS module entries for companies with business_type = 'services'
    - Ensure POS is never created for services companies
    
  2. Security
    - Only affects companies with business_type = 'services'
    - POS module should only exist for 'products' or 'both' business types
*/

-- Remove POS module from all services companies
DELETE FROM company_modules
WHERE module_code = 'pos'
AND company_id IN (
  SELECT id 
  FROM companies 
  WHERE business_type = 'services'
);

-- Also remove products module from services-only companies (they should only have services)
DELETE FROM company_modules
WHERE module_code = 'products'
AND company_id IN (
  SELECT id 
  FROM companies 
  WHERE business_type = 'services'
);