/*
  # Create function to check if user's company exists

  1. New Functions
    - `check_user_company_exists(user_id uuid)` - Returns true if user's company exists, false otherwise
    - Runs with SECURITY DEFINER to bypass RLS policies

  2. Security
    - Function is accessible to authenticated users
    - Uses SECURITY DEFINER to check company existence without RLS interference
*/

-- Function to check if a user's company still exists
CREATE OR REPLACE FUNCTION check_user_company_exists(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id uuid;
  v_company_exists boolean;
BEGIN
  -- Get the user's company_id from profiles
  SELECT company_id INTO v_company_id
  FROM profiles
  WHERE id = user_id;

  -- If no company_id, consider it as valid (user without company)
  IF v_company_id IS NULL THEN
    RETURN true;
  END IF;

  -- Check if the company exists
  SELECT EXISTS(
    SELECT 1 FROM companies WHERE id = v_company_id
  ) INTO v_company_exists;

  RETURN v_company_exists;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION check_user_company_exists(uuid) TO authenticated;
