/*
  # Recreate Check Duplicate Session Function

  1. Changes
    - Drop existing incompatible functions
    - Create the correct function with proper signature
    - Grant proper permissions
*/

-- Drop existing functions first
DROP FUNCTION IF EXISTS check_duplicate_session();
DROP FUNCTION IF EXISTS check_duplicate_session(text, uuid);
DROP FUNCTION IF EXISTS check_duplicate_session(uuid, text, text);

-- Create the correct function
CREATE OR REPLACE FUNCTION check_duplicate_session(
  p_user_id uuid,
  p_session_token text,
  p_browser_fingerprint text
)
RETURNS TABLE(has_duplicate boolean, active_session_id uuid, active_browser text)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_existing_session record;
BEGIN
  -- Clean up expired sessions
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND (
      expires_at < now()
      OR last_activity < now() - interval '15 minutes'
    );

  -- Check for existing active session with different fingerprint
  SELECT id, browser_fingerprint INTO v_existing_session
  FROM active_sessions
  WHERE user_id = p_user_id
    AND session_token != p_session_token
    AND browser_fingerprint != p_browser_fingerprint
    AND expires_at > now()
    AND last_activity > now() - interval '30 seconds'
  LIMIT 1;

  IF v_existing_session.id IS NOT NULL THEN
    RETURN QUERY SELECT true, v_existing_session.id, v_existing_session.browser_fingerprint;
  ELSE
    RETURN QUERY SELECT false, NULL::uuid, NULL::text;
  END IF;
END;
$$;

-- Create or replace upsert function
CREATE OR REPLACE FUNCTION upsert_user_session(
  p_user_id uuid,
  p_session_token text,
  p_browser_fingerprint text,
  p_ip_address text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session_id uuid;
BEGIN
  -- Delete old sessions for this user
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND (
      browser_fingerprint = p_browser_fingerprint
      OR expires_at < now()
      OR last_activity < now() - interval '15 minutes'
    );

  -- Create new session
  INSERT INTO active_sessions (
    user_id,
    session_token,
    browser_fingerprint,
    ip_address,
    last_activity,
    expires_at
  ) VALUES (
    p_user_id,
    p_session_token,
    p_browser_fingerprint,
    p_ip_address,
    now(),
    now() + interval '10 minutes'
  )
  RETURNING id INTO v_session_id;

  RETURN v_session_id;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION check_duplicate_session(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION check_duplicate_session(uuid, text, text) TO anon;
GRANT EXECUTE ON FUNCTION upsert_user_session(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION upsert_user_session(uuid, text, text, text) TO anon;
