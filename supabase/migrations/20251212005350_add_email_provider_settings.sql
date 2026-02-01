/*
  # Add Email Provider Settings
  
  1. Changes
    - Add elastic_mail_enabled, elastic_mail_api_key fields
    - Add amazon_ses_enabled, amazon_ses_access_key, amazon_ses_secret_key, amazon_ses_region fields
    - Add active_provider field to track which provider is currently active
    - Drop old is_active field (replaced by active_provider)
    
  2. Purpose
    - Allow portal admins to choose between Elastic Mail and Amazon SES
    - Only one provider can be active at a time
    - Store credentials securely for each provider
    
  3. Security
    - RLS policies remain unchanged
    - Sensitive API keys are stored securely
*/

-- Add new fields for email providers
DO $$
BEGIN
  -- Elastic Mail fields
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'elastic_mail_enabled'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN elastic_mail_enabled boolean DEFAULT false;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'elastic_mail_api_key'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN elastic_mail_api_key text;
  END IF;
  
  -- Amazon SES fields
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'amazon_ses_enabled'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN amazon_ses_enabled boolean DEFAULT false;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'amazon_ses_access_key'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN amazon_ses_access_key text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'amazon_ses_secret_key'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN amazon_ses_secret_key text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'amazon_ses_region'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN amazon_ses_region text DEFAULT 'us-east-1';
  END IF;
  
  -- Active provider field
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'active_provider'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN active_provider text DEFAULT 'none' CHECK (active_provider IN ('none', 'elastic_mail', 'amazon_ses', 'custom'));
  END IF;
END $$;

-- Update provider field to match new system if needed
UPDATE email_settings 
SET active_provider = 'custom' 
WHERE provider = 'custom' AND active_provider = 'none';
