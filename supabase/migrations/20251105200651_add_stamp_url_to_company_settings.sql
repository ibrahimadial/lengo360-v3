/*
  # Add stamp_url to company_settings

  1. Changes
    - Add `stamp_url` column to store the URL of the company stamp/seal image

  2. Notes
    - This was missing from the original table creation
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
