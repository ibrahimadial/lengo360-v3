/*
  # Add logo_path and stamp_path columns to company_settings

  1. Changes
    - Add `logo_path` column to store the storage path of the logo file
    - Add `stamp_path` column to store the storage path of the stamp file
    - These paths will make it easier to manage file deletions

  2. Notes
    - No RLS changes needed as the table already has proper policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_settings' AND column_name = 'logo_path'
  ) THEN
    ALTER TABLE company_settings ADD COLUMN logo_path text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_settings' AND column_name = 'stamp_path'
  ) THEN
    ALTER TABLE company_settings ADD COLUMN stamp_path text;
  END IF;
END $$;
