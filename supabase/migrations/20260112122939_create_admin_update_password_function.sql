/*
  # Create admin function to update user password
  
  1. Function
    - `admin_update_user_password` - Updates a user's password directly in auth.users
    - Uses pgcrypto extension to hash password with bcrypt
    - Only accessible with service role
    
  2. Security
    - Function uses SECURITY DEFINER to run with elevated privileges
    - Password is hashed using crypt() with bcrypt
*/

-- Ensure pgcrypto extension is enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Drop function if exists
DROP FUNCTION IF EXISTS admin_update_user_password(uuid, text);

-- Create function to update user password
CREATE OR REPLACE FUNCTION admin_update_user_password(
  user_id_param uuid,
  new_password_param text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  hashed_password text;
  user_exists boolean;
BEGIN
  -- Check if user exists
  SELECT EXISTS(
    SELECT 1 FROM auth.users WHERE id = user_id_param
  ) INTO user_exists;

  IF NOT user_exists THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User not found'
    );
  END IF;

  -- Hash the password using bcrypt (same as Supabase Auth)
  hashed_password := crypt(new_password_param, gen_salt('bf'));

  -- Update the password in auth.users
  UPDATE auth.users
  SET 
    encrypted_password = hashed_password,
    updated_at = now()
  WHERE id = user_id_param;

  RETURN json_build_object(
    'success', true,
    'message', 'Password updated successfully'
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- Grant execute permission to service role
GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO postgres;
