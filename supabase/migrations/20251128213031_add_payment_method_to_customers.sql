/*
  # Add payment_method column to customers table

  1. Changes
    - Add `payment_method` (text) column to customers table for payment preferences
    - This allows storing preferred payment method for clients and suppliers
  
  2. Security
    - No changes to RLS policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'payment_method'
  ) THEN
    ALTER TABLE customers ADD COLUMN payment_method text;
  END IF;
END $$;
