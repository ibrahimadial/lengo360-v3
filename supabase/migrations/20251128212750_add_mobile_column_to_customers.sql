/*
  # Add mobile column to customers table

  1. Changes
    - Add `mobile` (text) column to customers table for mobile phone numbers
    - This allows storing both phone and mobile numbers for clients and suppliers
  
  2. Security
    - No changes to RLS policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'mobile'
  ) THEN
    ALTER TABLE customers ADD COLUMN mobile text;
  END IF;
END $$;
