/*
  # Fix Duplicate Session Detection

  1. Improvements
    - Add grace period for reconnection (30 seconds)
    - Better cleanup of orphaned sessions
    - More reliable session management

  2. Changes
    - Update check_duplicate_session to add grace period
    - Clean up sessions that haven't been updated in 15 minutes
*/

-- Improved function to check for duplicate sessions with grace period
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
  -- Clean up expired sessions (sessions that expired OR haven't been updated in 15 minutes)
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND (
      expires_at < now()
      OR last_activity < now() - interval '15 minutes'
    );

  -- Wait a bit for any pending cleanup operations
  PERFORM pg_sleep(0.1);

  -- Check for existing active session with different fingerprint
  -- Only flag as duplicate if the session is recent (within grace period)
  SELECT id, browser_fingerprint INTO v_existing_session
  FROM active_sessions
  WHERE user_id = p_user_id
    AND session_token != p_session_token
    AND browser_fingerprint != p_browser_fingerprint
    AND expires_at > now()
    AND last_activity > now() - interval '30 seconds'  -- Grace period
  LIMIT 1;

  IF v_existing_session.id IS NOT NULL THEN
    RETURN QUERY SELECT true, v_existing_session.id, v_existing_session.browser_fingerprint;
  ELSE
    RETURN QUERY SELECT false, NULL::uuid, NULL::text;
  END IF;
END;
$$;

-- Improved upsert function with better cleanup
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
  -- Delete ALL old sessions for this user (expired or same browser)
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

-- Function to terminate ALL sessions for a user (useful for forced logout)
CREATE OR REPLACE FUNCTION terminate_all_user_sessions(
  p_user_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted_count integer;
BEGIN
  DELETE FROM active_sessions
  WHERE user_id = p_user_id;

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  RETURN v_deleted_count;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION terminate_all_user_sessions(uuid) TO authenticated;

-- Create index for last_activity for better performance
CREATE INDEX IF NOT EXISTS idx_active_sessions_last_activity ON active_sessions(last_activity);

-- Comment
COMMENT ON FUNCTION check_duplicate_session IS 'Check for duplicate sessions with 30 second grace period for reconnection';
COMMENT ON FUNCTION upsert_user_session IS 'Create or update user session with improved cleanup';
COMMENT ON FUNCTION terminate_all_user_sessions IS 'Terminate all sessions for a specific user';
