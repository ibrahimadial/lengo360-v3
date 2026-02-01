/*
  # Fix Email Provider Constraint for Elastic Mail

  1. Changes
    - Drop existing CHECK constraint on email_provider column
    - Add new CHECK constraint that accepts both 'elastic_email' and 'elastic_mail' as valid values
    - This allows both naming conventions to work with Elastic Email API
  
  2. Valid Email Providers
    - none: No email provider configured
    - smtp: Generic SMTP server
    - elastic_email: Elastic Email API (primary name)
    - elastic_mail: Elastic Email API (alternative name)
    - amazon_ses: Amazon Simple Email Service
*/

-- Drop the existing constraint
ALTER TABLE platform_settings 
DROP CONSTRAINT IF EXISTS platform_settings_email_provider_check;

-- Add new constraint with both elastic_email and elastic_mail
ALTER TABLE platform_settings
ADD CONSTRAINT platform_settings_email_provider_check 
CHECK (email_provider IN ('none', 'smtp', 'elastic_email', 'elastic_mail', 'amazon_ses'));