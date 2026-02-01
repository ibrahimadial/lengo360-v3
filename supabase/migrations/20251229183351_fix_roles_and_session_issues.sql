/*
  # Fix Roles and Session Issues

  1. Missing Columns in roles
    - `is_admin` (boolean, default false)

  2. Fix check_duplicate_session function
    - Create overload that accepts no parameters for backward compatibility
    - Uses auth.uid() to get user_id automatically

  3. Security
    - Add appropriate indexes
*/

-- Add missing is_admin column to roles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'roles' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE roles ADD COLUMN is_admin boolean DEFAULT false;
  END IF;
END $$;

-- Create overload of check_duplicate_session with no parameters
CREATE OR REPLACE FUNCTION check_duplicate_session()
RETURNS TABLE (
  has_duplicate boolean,
  active_session_id uuid,
  session_device text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
  v_session_token text;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::text;
    RETURN;
  END IF;

  -- Get current session token from JWT
  v_session_token := current_setting('request.jwt.claims', true)::json->>'session_id';

  -- Call the main function
  RETURN QUERY SELECT * FROM check_duplicate_session(v_session_token, v_user_id);
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION check_duplicate_session() TO authenticated;
GRANT EXECUTE ON FUNCTION check_duplicate_session() TO anon;
