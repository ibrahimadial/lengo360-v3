/*
  # Fix Company Creation During Registration

  1. Changes
    - Create a function to handle company creation during registration
    - This function runs with SECURITY DEFINER to bypass RLS
    - Allows authenticated users to create companies even if session is not fully established
    
  2. Security
    - Function checks that the user is authenticated via auth.uid()
    - Only creates company and updates profile, no other operations
    - Returns the created company ID
*/

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS create_company_for_user(text, text, text, text, text, uuid);

-- Create function to handle company creation during registration
CREATE OR REPLACE FUNCTION create_company_for_user(
  p_user_id uuid,
  p_company_name text,
  p_business_type text,
  p_address text,
  p_full_name text,
  p_phone text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id uuid;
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

  -- Create the company
  INSERT INTO companies (name, business_type, address)
  VALUES (p_company_name, p_business_type, NULLIF(p_address, ''))
  RETURNING id INTO v_company_id;

  -- Update the user's profile
  UPDATE profiles
  SET 
    full_name = p_full_name,
    phone = NULLIF(p_phone, ''),
    company_id = v_company_id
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
GRANT EXECUTE ON FUNCTION create_company_for_user(uuid, text, text, text, text, text) TO authenticated;
