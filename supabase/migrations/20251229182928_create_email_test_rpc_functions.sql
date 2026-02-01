/*
  # Create Email Test RPC Functions

  1. New Functions
    - `get_email_settings_for_sending` - Get email settings for a company to send emails
    - `update_smtp_test_result` - Update the last test result for email settings

  2. Security
    - Both functions use SECURITY DEFINER to bypass RLS
    - Only accessible to authenticated users
*/

-- Function to get email settings for sending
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
    es.active_provider,
    es.use_platform_credentials,
    es.from_email,
    es.from_name,
    es.reply_to_email as reply_to,
    es.smtp_host,
    es.smtp_port,
    es.smtp_username,
    es.smtp_password,
    es.smtp_encryption,
    es.aws_access_key_id,
    es.aws_secret_access_key,
    es.aws_region,
    es.elastic_email_api_key
  FROM email_settings es
  WHERE es.company_id = p_company_id
  LIMIT 1;
END;
$$;

-- Function to update SMTP test result
CREATE OR REPLACE FUNCTION update_smtp_test_result(
  p_company_id uuid,
  p_success boolean,
  p_error text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE email_settings
  SET 
    last_test_at = now(),
    last_test_success = p_success,
    last_test_error = p_error
  WHERE company_id = p_company_id;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_email_settings_for_sending(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_email_settings_for_sending(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION update_smtp_test_result(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION update_smtp_test_result(uuid, boolean, text) TO service_role;
