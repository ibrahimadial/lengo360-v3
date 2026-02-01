/*
  # Create company registration function

  1. New Functions
    - `create_company_for_user`: Creates a company and links it to user profile
    - Runs with SECURITY DEFINER to bypass RLS during registration

  2. Security
    - Function is SECURITY DEFINER (runs with elevated privileges)
    - Only allows authenticated users to call it
    - Automatically links company to calling user's profile
    - Logs the creation in platform_activity_logs

  3. Usage
    - Called during registration process
    - Bypasses RLS restrictions that would prevent company creation
*/

-- Function to create a company during registration
CREATE OR REPLACE FUNCTION create_company_for_user(
  p_name text,
  p_email text,
  p_phone text,
  p_address text,
  p_business_type text
)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_user_id uuid;
  v_company_id uuid;
  v_result jsonb;
BEGIN
  -- Get the current user ID
  v_user_id := auth.uid();
  
  -- Check if user is authenticated
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;

  -- Check if user already has a company
  IF EXISTS (SELECT 1 FROM profiles WHERE id = v_user_id AND company_id IS NOT NULL) THEN
    RAISE EXCEPTION 'User already has a company';
  END IF;

  -- Create the company
  INSERT INTO companies (name, email, phone, address, business_type)
  VALUES (p_name, p_email, p_phone, p_address, p_business_type)
  RETURNING id INTO v_company_id;

  -- Update user profile with company_id
  UPDATE profiles
  SET company_id = v_company_id
  WHERE id = v_user_id;

  -- Log the company creation
  INSERT INTO platform_activity_logs (
    company_id,
    action,
    details,
    ip_address
  ) VALUES (
    v_company_id,
    'company_created',
    jsonb_build_object(
      'company_name', p_name,
      'email', p_email,
      'business_type', p_business_type
    ),
    NULL
  );

  -- Return success with company data
  v_result := jsonb_build_object(
    'success', true,
    'company_id', v_company_id,
    'company_name', p_name
  );

  RETURN v_result;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_company_for_user(text, text, text, text, text) TO authenticated;
