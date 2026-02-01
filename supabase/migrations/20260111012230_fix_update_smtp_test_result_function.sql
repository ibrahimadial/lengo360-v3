/*
  # Fix update_smtp_test_result function

  1. Updates
    - Update function to use correct column names
    - Use last_test_success and last_test_error instead of test_error
*/

CREATE OR REPLACE FUNCTION update_smtp_test_result(
  p_company_id uuid, 
  p_success boolean, 
  p_error text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE email_settings
  SET 
    is_verified = p_success,
    last_test_success = p_success,
    last_test_at = now(),
    last_test_error = p_error,
    updated_at = now()
  WHERE company_id = p_company_id;
END;
$$;
