/*
  # Add Currency and Country Settings

  1. Changes
    - Add `currency` column to companies table (default: GNF)
    - Add `country` column to companies table (default: Guinée)
    - Add `default_currency` to company_settings table
    - Add `default_country` to company_settings table
    - Update existing records to use GNF and Guinée

  2. Security
    - No RLS changes needed (inherits existing policies)
*/

-- Add currency and country to companies table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'currency'
  ) THEN
    ALTER TABLE companies ADD COLUMN currency TEXT DEFAULT 'GNF';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'country'
  ) THEN
    ALTER TABLE companies ADD COLUMN country TEXT DEFAULT 'Guinée';
  END IF;
END $$;

-- Update existing companies to use GNF and Guinée
UPDATE companies 
SET 
  currency = COALESCE(currency, 'GNF'),
  country = COALESCE(country, 'Guinée')
WHERE currency IS NULL OR country IS NULL;

-- Add default_currency and default_country to company_settings if table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'company_settings'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'company_settings' AND column_name = 'default_currency'
    ) THEN
      ALTER TABLE company_settings ADD COLUMN default_currency TEXT DEFAULT 'GNF';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'company_settings' AND column_name = 'default_country'
    ) THEN
      ALTER TABLE company_settings ADD COLUMN default_country TEXT DEFAULT 'Guinée';
    END IF;

    -- Update existing settings
    UPDATE company_settings 
    SET 
      default_currency = COALESCE(default_currency, 'GNF'),
      default_country = COALESCE(default_country, 'Guinée')
    WHERE default_currency IS NULL OR default_country IS NULL;
  END IF;
END $$;