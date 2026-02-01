/*
  # Fix account_status values to match constraint

  Updates existing customer records to use the correct account_status values:
  - Changes 'open' to 'active'
  - Changes 'closed' to 'inactive'
  
  This ensures all existing data complies with the check constraint:
  account_status IN ('active', 'inactive', 'suspended')
*/

-- Update any records with 'open' to 'active'
UPDATE customers 
SET account_status = 'active' 
WHERE account_status = 'open';

-- Update any records with 'closed' to 'inactive'
UPDATE customers 
SET account_status = 'inactive' 
WHERE account_status = 'closed';
