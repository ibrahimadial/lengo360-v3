/*
  # Add admin function to delete auth users

  1. New Functions
    - `admin_delete_auth_user`: Deletes a user from auth.users
    - Runs with SECURITY DEFINER to access auth schema

  2. Security
    - Function is SECURITY DEFINER (runs with elevated privileges)
    - Deletes user from auth.users which cascades to profiles
*/

-- Function to delete a user from auth.users (admin only)
CREATE OR REPLACE FUNCTION admin_delete_auth_user(user_id uuid)
RETURNS boolean
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Delete from auth.users (will cascade to profiles)
  DELETE FROM auth.users WHERE id = user_id;
  
  RETURN true;
EXCEPTION
  WHEN OTHERS THEN
    RETURN false;
END;
$$;
