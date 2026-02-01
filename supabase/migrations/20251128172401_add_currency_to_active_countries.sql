/*
  # Add Currency to Active Countries

  1. Changes
    - Add `currency` column to active_countries table to store currency code (GNF, XOF, etc.)
    - Add `currency_symbol` column to store currency symbol (GNF, CFA, etc.)
    
  2. Notes
    - This will help display currency information in the countries table
    - Existing data will have NULL values for these new fields
*/

-- Add currency column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'active_countries' AND column_name = 'currency'
  ) THEN
    ALTER TABLE active_countries ADD COLUMN currency text;
  END IF;
END $$;

-- Add currency_symbol column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'active_countries' AND column_name = 'currency_symbol'
  ) THEN
    ALTER TABLE active_countries ADD COLUMN currency_symbol text;
  END IF;
END $$;

-- Update existing countries with their currencies
UPDATE active_countries
SET 
  currency = CASE country_name
    WHEN 'Guinée' THEN 'GNF'
    WHEN 'Sénégal' THEN 'XOF'
    WHEN 'Mali' THEN 'XOF'
    WHEN 'Côte d''Ivoire' THEN 'XOF'
    WHEN 'Burkina Faso' THEN 'XOF'
    WHEN 'Niger' THEN 'XOF'
    WHEN 'Bénin' THEN 'XOF'
    WHEN 'Togo' THEN 'XOF'
    WHEN 'Ghana' THEN 'GHS'
    WHEN 'Nigeria' THEN 'NGN'
    ELSE NULL
  END,
  currency_symbol = CASE country_name
    WHEN 'Guinée' THEN 'GNF'
    WHEN 'Sénégal' THEN 'FCFA'
    WHEN 'Mali' THEN 'FCFA'
    WHEN 'Côte d''Ivoire' THEN 'FCFA'
    WHEN 'Burkina Faso' THEN 'FCFA'
    WHEN 'Niger' THEN 'FCFA'
    WHEN 'Bénin' THEN 'FCFA'
    WHEN 'Togo' THEN 'FCFA'
    WHEN 'Ghana' THEN 'GH₵'
    WHEN 'Nigeria' THEN '₦'
    ELSE NULL
  END
WHERE currency IS NULL;