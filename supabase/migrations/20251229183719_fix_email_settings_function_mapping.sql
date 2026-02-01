/*
  # Fix Email Settings Function Mapping

  1. Updates
    - Fix `get_email_settings_for_sending` to map correct column names
    - Add missing columns to email_settings if needed

  2. Changes
    - Map provider -> active_provider
    - Map use_lengo360_elastic -> use_platform_credentials
    - Map smtp_user -> smtp_username
    - Map amazon_ses_* -> aws_*
    - Add smtp_encryption column if missing
*/

-- Add missing columns to email_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'smtp_encryption'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN smtp_encryption text DEFAULT 'tls';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'last_test_at'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN last_test_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'last_test_success'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN last_test_success boolean;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_settings' AND column_name = 'last_test_error'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN last_test_error text;
  END IF;
END $$;

-- Update the function with correct column mapping
CREATE OR REPLACE FUNCTION get_email_settings_for_sending(p_company_id uuid)
RETURNS TABLE (
  active_provider text,
  use_platform_credentials boolean,
  from_email text,
  from_name text,
  reply_to text,
  smtp_host text,
  smtp_port integer,
  smtp_username text,
  smtp_password text,
  smtp_encryption text,
  aws_access_key_id text,
  aws_secret_access_key text,
  aws_region text,
  elastic_email_api_key text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(es.provider, 'custom') as active_provider,
    COALESCE(es.use_lengo360_elastic, false) as use_platform_credentials,
    es.from_email,
    es.from_name,
    es.reply_to_email as reply_to,
    es.smtp_host,
    es.smtp_port,
    es.smtp_user as smtp_username,
    es.smtp_password,
    COALESCE(es.smtp_encryption, 'tls') as smtp_encryption,
    es.amazon_ses_access_key_id as aws_access_key_id,
    es.amazon_ses_secret_access_key as aws_secret_access_key,
    es.amazon_ses_region as aws_region,
    es.elastic_email_api_key
  FROM email_settings es
  WHERE es.company_id = p_company_id
  LIMIT 1;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_email_settings_for_sending(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_email_settings_for_sending(uuid) TO service_role;
