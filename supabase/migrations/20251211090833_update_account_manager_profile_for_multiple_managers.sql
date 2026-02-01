/*
  # Update Account Manager Profile for Multiple Managers

  1. Changes
    - Add `is_active` field to support active/inactive managers
    - Add `specialties` field for areas of expertise
    - Add `languages` field for supported languages
    - Add indexes for better performance

  2. Notes
    - Existing data is preserved
    - All current managers remain active by default
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'account_manager_profile' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE account_manager_profile ADD COLUMN is_active boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'account_manager_profile' AND column_name = 'specialties'
  ) THEN
    ALTER TABLE account_manager_profile ADD COLUMN specialties text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'account_manager_profile' AND column_name = 'languages'
  ) THEN
    ALTER TABLE account_manager_profile ADD COLUMN languages text DEFAULT 'Français';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_account_manager_is_active ON account_manager_profile(is_active);
CREATE INDEX IF NOT EXISTS idx_account_manager_name ON account_manager_profile(name);
