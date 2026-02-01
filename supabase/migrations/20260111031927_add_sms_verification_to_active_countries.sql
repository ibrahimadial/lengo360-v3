/*
  # Add SMS Verification Control to Active Countries

  ## Summary
  Add the ability for platform admins to enable or disable SMS verification for each country.
  Currently, SMS verification is hardcoded for Guinea only. This migration adds a flexible
  configuration column to the active_countries table.

  ## Changes
  1. Add `sms_verification_enabled` column to `active_countries` table
  2. Set default values:
     - Guinea: SMS verification enabled (true)
     - Morocco: SMS verification disabled (false)
     - All others: SMS verification disabled (false) by default

  ## Notes
  - Platform admins can toggle this setting in the Countries Manager
  - Frontend will check this setting during registration to determine if SMS verification is required
*/

-- Add sms_verification_enabled column to active_countries
ALTER TABLE active_countries
ADD COLUMN IF NOT EXISTS sms_verification_enabled boolean DEFAULT false;

-- Set SMS verification to enabled for Guinea (country with +224 code)
UPDATE active_countries
SET sms_verification_enabled = true
WHERE phone_prefix = '+224';

-- Ensure all other countries have SMS verification disabled by default
UPDATE active_countries
SET sms_verification_enabled = false
WHERE phone_prefix != '+224';

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_active_countries_sms_verification 
ON active_countries(sms_verification_enabled);
