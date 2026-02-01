/*
  # Modify Customers Sales Rep to UUID

  1. Changes
    - Change `sales_rep` column type from text to uuid
    - Add foreign key constraint to sales_representatives table
    
  2. Notes
    - This allows proper relationship between customers and sales representatives
    - Existing text data will be cleared during migration
*/

-- First, clear existing data in sales_rep column
UPDATE customers SET sales_rep = NULL WHERE sales_rep IS NOT NULL;

-- Drop the column and recreate it as uuid with foreign key
ALTER TABLE customers DROP COLUMN IF EXISTS sales_rep;

ALTER TABLE customers ADD COLUMN sales_rep uuid REFERENCES sales_representatives(id) ON DELETE SET NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_customers_sales_rep ON customers(sales_rep);