/*
  # Remove and fix Elastic Email constraint

  1. Changes
    - First drop the old constraint
    - Then update existing data from 'elastic_mail' to 'elastic_email'
    - Add new constraint with correct 'elastic_email' value
  
  2. Notes
    - Order matters: drop constraint first to allow UPDATE
    - Elastic Email is the correct company name
*/

-- Drop the old constraint FIRST
ALTER TABLE email_settings 
DROP CONSTRAINT IF EXISTS email_settings_active_provider_check;

-- Now update existing rows (constraint is gone, no error)
UPDATE email_settings 
SET 
  active_provider = 'elastic_email',
  provider = 'elastic_email'
WHERE active_provider = 'elastic_mail' OR provider = 'elastic_mail';

-- Add the corrected constraint with 'elastic_email'
ALTER TABLE email_settings 
ADD CONSTRAINT email_settings_active_provider_check 
CHECK (active_provider = ANY (ARRAY['none'::text, 'elastic_email'::text, 'amazon_ses'::text, 'custom'::text]));
