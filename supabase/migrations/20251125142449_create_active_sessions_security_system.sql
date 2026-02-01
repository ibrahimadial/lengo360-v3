/*
  # Create Active Sessions Security System

  1. New Tables
    - `active_sessions`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `session_token` (text, unique) - Token unique pour chaque session
      - `browser_fingerprint` (text) - Empreinte du navigateur
      - `ip_address` (text)
      - `last_activity` (timestamptz) - Dernière activité
      - `created_at` (timestamptz)
      - `expires_at` (timestamptz)

  2. Security
    - Enable RLS on `active_sessions` table
    - Add policies for users to manage their own sessions
    - Add function to check for duplicate sessions
    - Add function to clean up expired sessions

  3. Features
    - Auto-logout after 10 minutes of inactivity
    - One active session per user (single browser/device)
    - Session validation and cleanup
*/

-- Create active_sessions table
CREATE TABLE IF NOT EXISTS active_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_token text UNIQUE NOT NULL,
  browser_fingerprint text NOT NULL,
  ip_address text,
  last_activity timestamptz DEFAULT now() NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  expires_at timestamptz DEFAULT (now() + interval '10 minutes') NOT NULL
);

-- Enable RLS
ALTER TABLE active_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own sessions"
  ON active_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sessions"
  ON active_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
  ON active_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
  ON active_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_active_sessions_user_id ON active_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_active_sessions_token ON active_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_active_sessions_expires_at ON active_sessions(expires_at);

-- Function to check if user has an active session on another browser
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
  -- Clean up expired sessions first
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND expires_at < now();

  -- Check for existing active session with different fingerprint
  SELECT id, browser_fingerprint INTO v_existing_session
  FROM active_sessions
  WHERE user_id = p_user_id
    AND session_token != p_session_token
    AND browser_fingerprint != p_browser_fingerprint
    AND expires_at > now()
  LIMIT 1;

  IF v_existing_session.id IS NOT NULL THEN
    RETURN QUERY SELECT true, v_existing_session.id, v_existing_session.browser_fingerprint;
  ELSE
    RETURN QUERY SELECT false, NULL::uuid, NULL::text;
  END IF;
END;
$$;

-- Function to create or update session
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
  -- Delete old sessions for this user and browser
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND (
      browser_fingerprint = p_browser_fingerprint
      OR expires_at < now()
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

-- Function to update session activity
CREATE OR REPLACE FUNCTION update_session_activity(
  p_session_token text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE active_sessions
  SET 
    last_activity = now(),
    expires_at = now() + interval '10 minutes'
  WHERE session_token = p_session_token
    AND expires_at > now();

  RETURN FOUND;
END;
$$;

-- Function to terminate session
CREATE OR REPLACE FUNCTION terminate_session(
  p_session_token text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM active_sessions
  WHERE session_token = p_session_token;

  RETURN FOUND;
END;
$$;

-- Function to clean up all expired sessions (run periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted_count integer;
BEGIN
  DELETE FROM active_sessions
  WHERE expires_at < now();
  
  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  RETURN v_deleted_count;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION check_duplicate_session(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION upsert_user_session(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION update_session_activity(text) TO authenticated;
GRANT EXECUTE ON FUNCTION terminate_session(text) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_sessions() TO authenticated;
