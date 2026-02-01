/*
  # Add business_type to companies table

  1. Changes
    - Add `business_type` column to `companies` table
      - Type: text with check constraint
      - Values: 'products', 'services', 'both'
      - Default: 'both'
    
  2. Purpose
    - Allow users to specify their business type during registration
    - Use this to customize the interface based on business needs
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'companies' AND column_name = 'business_type'
  ) THEN
    ALTER TABLE companies 
    ADD COLUMN business_type text DEFAULT 'both' CHECK (business_type IN ('products', 'services', 'both'));
  END IF;
END $$;