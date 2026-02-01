/*
  # Fix password reset with correct pgcrypto usage

  1. Changes
    - Ensure pgcrypto extension is enabled
    - Fix function to use correct schema for crypt and gen_salt
*/

-- Ensure pgcrypto extension is enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;

-- Drop the old function
DROP FUNCTION IF EXISTS admin_update_user_password(uuid, text);

-- Create function with correct extension references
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
  user_exists boolean;
  hashed_password text;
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

  -- Hash the password using pgcrypto (same as Supabase Auth)
  hashed_password := extensions.crypt(new_password_param, extensions.gen_salt('bf'));

  -- Update the password
  UPDATE auth.users
  SET
    encrypted_password = hashed_password,
    updated_at = now(),
    email_confirmed_at = COALESCE(email_confirmed_at, now()),
    confirmation_sent_at = COALESCE(confirmation_sent_at, now())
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

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO postgres;
GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_update_user_password(uuid, text) TO anon;
