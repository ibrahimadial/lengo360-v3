/*
  # Fix Email Settings for Elastic Email Configuration
  
  1. Changes
    - Add `elastic_email_api_key` column for custom Elastic Email accounts
    - Add `use_lengo360_elastic` boolean to indicate if using Lengo360's free service
    - Add `amazon_ses_access_key_id` and `amazon_ses_secret_access_key` for AWS SES
    - Add `amazon_ses_region` for AWS SES region
    - Ensure `provider` column exists (already exists based on schema)
  
  2. Notes
    - When `use_lengo360_elastic` is true, no API key is required
    - When false, `elastic_email_api_key` must be provided by the user
*/

-- Add Elastic Email columns
ALTER TABLE email_settings 
ADD COLUMN IF NOT EXISTS elastic_email_api_key text,
ADD COLUMN IF NOT EXISTS use_lengo360_elastic boolean DEFAULT true;

-- Add Amazon SES columns
ALTER TABLE email_settings 
ADD COLUMN IF NOT EXISTS amazon_ses_access_key_id text,
ADD COLUMN IF NOT EXISTS amazon_ses_secret_access_key text,
ADD COLUMN IF NOT EXISTS amazon_ses_region text DEFAULT 'us-east-1';
