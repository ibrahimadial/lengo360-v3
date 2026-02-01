/*
  # Add missing fields to customers table

  1. Changes
    - Add `rccm` (text) - RCCM registration number
    - Add `nif_code` (text) - NIF tax code
    - Add `vat_number` (text) - VAT number
    - Add `legal_entity_type` (text) - Legal entity type (SARL, SA, etc.)
    - Add `currency` (text) - Preferred currency
    - Add `effectifs` (text) - Number of employees
    - Add `payment_terms` (text) - Payment terms
    - Add `tags` (text) - Tags for categorization
    - Add `status` (text) - Client status
    - Add `third_party_nature` (text) - Nature: client, supplier, prospect
    - Add `supplier_code` (text) - Supplier code
    - Add `account_status` (text) - Account status
  
  2. Security
    - No changes to RLS policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'rccm'
  ) THEN
    ALTER TABLE customers ADD COLUMN rccm text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'nif_code'
  ) THEN
    ALTER TABLE customers ADD COLUMN nif_code text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'vat_number'
  ) THEN
    ALTER TABLE customers ADD COLUMN vat_number text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'legal_entity_type'
  ) THEN
    ALTER TABLE customers ADD COLUMN legal_entity_type text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'currency'
  ) THEN
    ALTER TABLE customers ADD COLUMN currency text DEFAULT 'GNF';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'effectifs'
  ) THEN
    ALTER TABLE customers ADD COLUMN effectifs text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'payment_terms'
  ) THEN
    ALTER TABLE customers ADD COLUMN payment_terms text DEFAULT '30';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'tags'
  ) THEN
    ALTER TABLE customers ADD COLUMN tags text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'status'
  ) THEN
    ALTER TABLE customers ADD COLUMN status text DEFAULT 'client';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'third_party_nature'
  ) THEN
    ALTER TABLE customers ADD COLUMN third_party_nature text DEFAULT 'client';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'supplier_code'
  ) THEN
    ALTER TABLE customers ADD COLUMN supplier_code text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'account_status'
  ) THEN
    ALTER TABLE customers ADD COLUMN account_status text DEFAULT 'open';
  END IF;
END $$;
