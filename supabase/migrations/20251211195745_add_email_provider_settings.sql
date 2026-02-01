/*
  # Add Email Provider Settings for Amazon SES and Elastic Mail

  1. Changes
    - Add AWS access credentials fields for Amazon SES
    - Add API key field for Elastic Mail
    - Add region field for Amazon SES
    - Update provider field to support 'amazon_ses' and 'elastic_mail'

  2. Fields Added
    - `aws_access_key_id` - AWS Access Key ID for Amazon SES
    - `aws_secret_access_key` - AWS Secret Access Key for Amazon SES
    - `aws_region` - AWS Region for Amazon SES (e.g., us-east-1, eu-west-1)
    - `elastic_mail_api_key` - API Key for Elastic Mail service

  3. Notes
    - These fields replace the SMTP/IMAP configuration for OTP and email verification
    - Existing fields (from_email, from_name) remain for both providers
    - The provider field determines which credentials to use
*/

-- Add new fields for email providers
ALTER TABLE email_settings
  ADD COLUMN IF NOT EXISTS aws_access_key_id text,
  ADD COLUMN IF NOT EXISTS aws_secret_access_key text,
  ADD COLUMN IF NOT EXISTS aws_region text DEFAULT 'us-east-1',
  ADD COLUMN IF NOT EXISTS elastic_mail_api_key text;

-- Update the provider field comment
COMMENT ON COLUMN email_settings.provider IS 'Email provider: custom, gmail, outlook, yahoo, office365, amazon_ses, elastic_mail';
