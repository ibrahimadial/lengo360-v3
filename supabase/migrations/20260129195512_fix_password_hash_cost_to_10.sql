/*
  # Fix password hash to use bcrypt cost 10

  1. Changes
    - Update admin_update_user_password to use bcrypt cost 10 (default Supabase)
    - This ensures compatibility with Supabase Auth login
*/

-- Drop the old function
DROP FUNCTION IF EXISTS admin_update_user_password(uuid, text);

-- Create function with bcrypt cost 10 (Supabase standard)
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

  -- Hash the password with bcrypt cost 10 (Supabase default)
  hashed_password := extensions.crypt(new_password_param, extensions.gen_salt('bf', 10));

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
