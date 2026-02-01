/*
  # Fix admin password update function with pgcrypto schema

  1. Changes
    - Update admin_update_user_password function to use correct schema for pgcrypto
    - Add extensions schema to search_path
    - Use fully qualified function names for gen_salt and crypt
*/

-- Drop existing function
DROP FUNCTION IF EXISTS admin_update_user_password(uuid, text);

-- Create function with correct schema references
CREATE OR REPLACE FUNCTION admin_update_user_password(
  user_id_param uuid,
  new_password_param text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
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
  -- Use extensions.crypt and extensions.gen_salt explicitly
  hashed_password := extensions.crypt(new_password_param, extensions.gen_salt('bf'));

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
GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO authenticated;
