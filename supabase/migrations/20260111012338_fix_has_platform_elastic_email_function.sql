/*
  # Fix has_platform_elastic_email function

  1. Updates
    - Update function to use correct column name elastic_mail_api_key
*/

CREATE OR REPLACE FUNCTION has_platform_elastic_email()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM platform_settings 
    WHERE email_provider = 'elastic_email' 
    AND elastic_mail_api_key IS NOT NULL 
    AND elastic_mail_api_key != ''
  );
END;
$$;
