/*
  # Add slogan and legal info to companies
  
  1. Changes
    - Add `slogan` (text) - Company slogan/tagline displayed on quotes
    - Add `legal_info` (text) - Legal information (e.g., "SARLU - Capital de 7 000 000 FG")
    - Add `website` (text) - Company website
  
  2. Security
    - No changes to RLS policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'slogan'
  ) THEN
    ALTER TABLE companies ADD COLUMN slogan text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'legal_info'
  ) THEN
    ALTER TABLE companies ADD COLUMN legal_info text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'website'
  ) THEN
    ALTER TABLE companies ADD COLUMN website text;
  END IF;
END $$;