/*
  # Add effectifs and logo fields to customers table

  1. Changes to `customers` table
    - Add `effectifs` (integer) - Number of employees
    - Add `logo_url` (text) - URL of company logo
    - Remove dependency on tax_id (keep for backwards compatibility but not required)

  2. No changes to security
    - RLS is already enabled on customers table
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'effectifs'
  ) THEN
    ALTER TABLE customers ADD COLUMN effectifs integer;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'logo_url'
  ) THEN
    ALTER TABLE customers ADD COLUMN logo_url text;
  END IF;
END $$;