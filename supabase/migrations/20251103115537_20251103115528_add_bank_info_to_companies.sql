/*
  # Add bank information to companies table

  1. Changes
    - Add `bank_name` column to `companies` table for the bank name
    - Add `bank_account_number` column to `companies` table for the account number
    - Add `bank_iban` column to `companies` table for IBAN
    - Add `bank_swift` column to `companies` table for SWIFT/BIC code

  2. Details
    - All fields are optional (text type, nullable)
    - These fields will be used to display bank information on invoices and quotes
*/

-- Add bank_name column to companies table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'bank_name'
  ) THEN
    ALTER TABLE companies ADD COLUMN bank_name text;
  END IF;
END $$;

-- Add bank_account_number column to companies table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'bank_account_number'
  ) THEN
    ALTER TABLE companies ADD COLUMN bank_account_number text;
  END IF;
END $$;

-- Add bank_iban column to companies table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'bank_iban'
  ) THEN
    ALTER TABLE companies ADD COLUMN bank_iban text;
  END IF;
END $$;

-- Add bank_swift column to companies table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'bank_swift'
  ) THEN
    ALTER TABLE companies ADD COLUMN bank_swift text;
  END IF;
END $$;
