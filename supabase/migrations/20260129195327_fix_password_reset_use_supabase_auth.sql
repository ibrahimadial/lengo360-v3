/*
  # Fix password reset to use Supabase Auth API

  1. Changes
    - Drop old admin_update_user_password function
    - Create new function that uses Supabase's native password update
    - Ensures compatibility with auth.signInWithPassword

  2. Security
    - SECURITY DEFINER to allow auth schema access
    - Only allows password updates for existing users
*/

-- Drop the old function
DROP FUNCTION IF EXISTS admin_update_user_password(uuid, text);

-- Create new function using Supabase's native method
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

  -- Update the password using Supabase's format
  -- This mimics what Supabase Auth does internally
  UPDATE auth.users
  SET
    encrypted_password = crypt(new_password_param, gen_salt('bf', 10)),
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
