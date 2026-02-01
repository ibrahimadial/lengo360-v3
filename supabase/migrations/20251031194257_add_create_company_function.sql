/*
  # Add Function to Create Company and Link to User

  1. New Function
    - `create_company_for_user`: Creates a company and links it to the user's profile in one atomic operation
    - Bypasses RLS issues by running with elevated privileges
    
  2. Security
    - Function runs with SECURITY DEFINER to bypass RLS
    - Only allows users to create companies for themselves
    - Returns the created company ID
*/

CREATE OR REPLACE FUNCTION create_company_for_user(
  company_name text,
  company_email text DEFAULT NULL,
  company_phone text DEFAULT NULL,
  company_address text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_company_id uuid;
  user_id uuid;
BEGIN
  -- Get the authenticated user's ID
  user_id := auth.uid();
  
  IF user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Insert the new company
  INSERT INTO companies (name, email, phone, address, subscription_plan)
  VALUES (company_name, company_email, company_phone, company_address, 'business')
  RETURNING id INTO new_company_id;
  
  -- Link the company to the user's profile
  UPDATE profiles
  SET company_id = new_company_id
  WHERE id = user_id;
  
  RETURN new_company_id;
END;
$$;