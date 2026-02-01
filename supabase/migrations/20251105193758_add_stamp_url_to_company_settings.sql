/*
  # Add stamp_url column to company_settings

  1. Changes
    - Add `stamp_url` column to `company_settings` table
      - This will store the URL of the company's official stamp/seal
      - The stamp will be displayed on official documents

  2. Notes
    - No RLS changes needed as the table already has proper policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_settings' AND column_name = 'stamp_url'
  ) THEN
    ALTER TABLE company_settings ADD COLUMN stamp_url text;
  END IF;
END $$;
