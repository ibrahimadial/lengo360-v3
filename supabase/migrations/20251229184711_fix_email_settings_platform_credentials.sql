/*
  # Fix Email Settings to Use Platform Credentials

  1. Updates
    - Fix `get_email_settings_for_sending` to fetch Elastic Email API key from platform_settings when use_platform_credentials is true

  2. Changes
    - When use_platform_credentials is true, fetch elastic_email_api_key from platform_settings instead of email_settings
*/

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
DECLARE
  v_use_platform_creds boolean;
  v_platform_elastic_key text;
BEGIN
  -- First, get the company's email settings to check if they use platform credentials
  SELECT COALESCE(es.use_lengo360_elastic, false)
  INTO v_use_platform_creds
  FROM email_settings es
  WHERE es.company_id = p_company_id;

  -- If using platform credentials, get the platform's Elastic Email API key
  IF v_use_platform_creds THEN
    SELECT ps.elastic_email_api_key
    INTO v_platform_elastic_key
    FROM platform_settings ps
    WHERE ps.id = 1
    LIMIT 1;
  END IF;

  -- Return the settings with the appropriate Elastic Email API key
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
    CASE
      WHEN COALESCE(es.use_lengo360_elastic, false) THEN COALESCE(v_platform_elastic_key, es.elastic_email_api_key)
      ELSE es.elastic_email_api_key
    END as elastic_email_api_key
  FROM email_settings es
  WHERE es.company_id = p_company_id
  LIMIT 1;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_email_settings_for_sending(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_email_settings_for_sending(uuid) TO service_role;
