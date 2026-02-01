/*
  # Create helper function to check if company exists

  1. New Functions
    - check_company_exists - Verify if a company exists in the system
*/

CREATE OR REPLACE FUNCTION check_company_exists(p_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exists boolean;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM companies WHERE id = p_company_id
  ) INTO v_exists;
  
  RETURN v_exists;
END;
$$;

GRANT EXECUTE ON FUNCTION check_company_exists(uuid) TO authenticated;
