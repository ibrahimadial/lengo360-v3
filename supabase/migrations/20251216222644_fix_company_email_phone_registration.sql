/*
  # Fix Company Email and Phone Registration

  1. Changes
    - Update create_company_for_user function to store email and phone in companies table
    - This ensures company contact information is properly displayed in the admin portal
    
  2. Notes
    - Email comes from auth.users table
    - Phone comes from the registration form
*/

-- Drop existing function
DROP FUNCTION IF EXISTS create_company_for_user(uuid, text, text, text, text, text, text, text, text, text);

-- Create updated function with email and phone storage in companies
CREATE OR REPLACE FUNCTION create_company_for_user(
  p_user_id uuid,
  p_company_name text,
  p_business_type text,
  p_address text,
  p_full_name text,
  p_phone text,
  p_business_sector text DEFAULT NULL,
  p_civilite text DEFAULT NULL,
  p_first_name text DEFAULT NULL,
  p_last_name text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id uuid;
  v_user_email text;
  v_result jsonb;
BEGIN
  -- Verify the user exists in auth.users
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'User does not exist';
  END IF;

  -- Check if user already has a company
  IF EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id AND company_id IS NOT NULL) THEN
    RAISE EXCEPTION 'User already has a company';
  END IF;

  -- Get user email from auth.users
  SELECT email INTO v_user_email FROM auth.users WHERE id = p_user_id;

  -- Create the company with business_sector, email, and phone
  INSERT INTO companies (name, business_type, address, business_sector, email, phone)
  VALUES (
    p_company_name, 
    p_business_type, 
    NULLIF(p_address, ''), 
    NULLIF(p_business_sector, ''),
    v_user_email,
    NULLIF(p_phone, '')
  )
  RETURNING id INTO v_company_id;

  -- Update the user's profile with all details
  UPDATE profiles
  SET 
    full_name = p_full_name,
    phone = NULLIF(p_phone, ''),
    company_id = v_company_id,
    civilite = NULLIF(p_civilite, ''),
    first_name = NULLIF(p_first_name, ''),
    last_name = NULLIF(p_last_name, '')
  WHERE id = p_user_id;

  -- Return the result
  v_result := jsonb_build_object(
    'success', true,
    'company_id', v_company_id
  );

  RETURN v_result;
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_company_for_user(uuid, text, text, text, text, text, text, text, text, text) TO authenticated;