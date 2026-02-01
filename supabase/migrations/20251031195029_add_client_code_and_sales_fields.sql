/*
  # Add Client and Supplier Codes and Sales Rep Fields

  1. New Columns Added to customers table
    - `client_code` (text, unique): Unique client code
    - `supplier_code` (text, unique): Unique supplier code
    - `sales_rep` (text): Name of sales representative
    - `third_party_nature` (text): Nature of third party (client, supplier, both)
    
  2. Notes
    - These fields support comprehensive client management
    - Client and supplier codes must be unique across the company
    - Status field already exists and will be used for "État"
*/

-- Add client_code column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'client_code'
  ) THEN
    ALTER TABLE customers ADD COLUMN client_code text UNIQUE;
  END IF;
END $$;

-- Add supplier_code column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'supplier_code'
  ) THEN
    ALTER TABLE customers ADD COLUMN supplier_code text UNIQUE;
  END IF;
END $$;

-- Add sales_rep column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'sales_rep'
  ) THEN
    ALTER TABLE customers ADD COLUMN sales_rep text;
  END IF;
END $$;

-- Add third_party_nature column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'third_party_nature'
  ) THEN
    ALTER TABLE customers ADD COLUMN third_party_nature text DEFAULT 'client';
    ALTER TABLE customers ADD CONSTRAINT customers_third_party_nature_check 
      CHECK (third_party_nature IN ('client', 'supplier', 'both'));
  END IF;
END $$;