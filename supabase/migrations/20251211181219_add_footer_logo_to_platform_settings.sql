/*
  # Add footer logo to platform settings

  1. Changes
    - Add `footer_logo_url` column to `platform_settings` table
    - This allows separate logo configuration for header and footer
  
  2. Notes
    - Optional field, defaults to NULL
    - Can use different logo dimensions for footer (typically horizontal and smaller)
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'platform_settings' 
    AND column_name = 'footer_logo_url'
  ) THEN
    ALTER TABLE platform_settings 
    ADD COLUMN footer_logo_url TEXT;
  END IF;
END $$;