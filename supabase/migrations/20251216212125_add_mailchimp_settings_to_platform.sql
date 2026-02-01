/*
  # Add Mailchimp Settings to Platform

  1. Changes
    - Add `mailchimp_api_key` column to store Mailchimp API key (encrypted)
    - Add `mailchimp_server_prefix` column to store server prefix (e.g., us1, us2)
    - Add `mailchimp_list_id` column to store default audience/list ID
    - Add `newsletter_provider` column to choose between 'elastic_email', 'mailchimp', or 'none'
  
  2. Notes
    - Mailchimp API requires: API key, server prefix, and list ID
    - Server prefix is extracted from API key or provided separately
    - Default newsletter_provider is 'elastic_email' for backward compatibility
*/

-- Add Mailchimp settings columns
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS newsletter_provider text DEFAULT 'elastic_email' CHECK (newsletter_provider IN ('elastic_email', 'mailchimp', 'none')),
ADD COLUMN IF NOT EXISTS mailchimp_api_key text,
ADD COLUMN IF NOT EXISTS mailchimp_server_prefix text,
ADD COLUMN IF NOT EXISTS mailchimp_list_id text;

-- Add comment for clarity
COMMENT ON COLUMN platform_settings.newsletter_provider IS 'Newsletter service provider: elastic_email, mailchimp, or none';
COMMENT ON COLUMN platform_settings.mailchimp_api_key IS 'Mailchimp API key for newsletter management';
COMMENT ON COLUMN platform_settings.mailchimp_server_prefix IS 'Mailchimp server prefix (e.g., us1, us2)';
COMMENT ON COLUMN platform_settings.mailchimp_list_id IS 'Default Mailchimp audience/list ID for newsletter subscriptions';