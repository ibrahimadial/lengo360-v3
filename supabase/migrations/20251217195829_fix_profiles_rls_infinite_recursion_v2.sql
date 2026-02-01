/*
  # Fix infinite recursion in profiles RLS policies

  1. Changes
    - Remove the recursive policy that causes 500 errors
    - Simplify to allow users to view all profiles from their company
    - Use SECURITY DEFINER function to break recursion
  
  2. Security
    - Maintain the same security level without recursion
*/

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Users can view profiles from their company" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;

-- Create a function to get current user's company_id (breaks recursion with SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.get_user_company_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_user_company_id() TO authenticated;

-- Recreate policies without recursion
CREATE POLICY "Users can view their own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can view profiles from same company"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (company_id = public.get_user_company_id());
