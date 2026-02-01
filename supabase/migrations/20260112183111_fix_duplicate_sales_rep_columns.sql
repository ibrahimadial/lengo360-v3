/*
  # Fix duplicate sales representative columns in customers table
  
  1. Changes
    - Remove the duplicate `sales_representative_id` column from customers table
    - Keep only `sales_rep` column which is used in the application
  
  2. Notes
    - No data migration needed as both columns are currently NULL
    - This prevents confusion and potential errors from having duplicate foreign keys
*/

-- Drop the duplicate sales_representative_id column
ALTER TABLE customers DROP COLUMN IF EXISTS sales_representative_id;
