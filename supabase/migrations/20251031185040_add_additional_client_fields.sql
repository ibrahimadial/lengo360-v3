/*
  # Add additional fields to customers table

  1. Changes to `customers` table
    - Add `rccm` (text) - Registre de Commerce et du Crédit Mobilier
    - Add `nif_code` (text) - Numéro d'Identification Fiscale
    - Add `vat_number` (text) - Numéro de TVA
    - Add `legal_entity_type` (text) - Type d'entité légale
    - Add `currency` (text) - Devise with default 'GNF'
    - Modify `country` to be more structured (will use select in UI)

  2. No changes to security
    - RLS is already enabled on customers table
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
END $$;