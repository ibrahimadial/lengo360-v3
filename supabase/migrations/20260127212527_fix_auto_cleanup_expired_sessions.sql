/*
  # Fix Auto Cleanup Expired Sessions

  1. Changes
    - Drop and recreate the cleanup_expired_sessions function
    - Create a trigger to automatically clean up expired sessions on insert
  
  2. Security
    - Removes sessions that have expired or been inactive for more than 30 minutes
    - Keeps the database clean and prevents false "active connection" warnings
*/

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS cleanup_expired_sessions();

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM active_sessions
  WHERE expires_at < NOW()
  OR last_activity < NOW() - INTERVAL '30 minutes';
END;
$$;

-- Create a trigger function to automatically clean up on inserts
CREATE OR REPLACE FUNCTION trigger_cleanup_expired_sessions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Nettoyer les anciennes sessions avant d'insérer une nouvelle
  PERFORM cleanup_expired_sessions();
  
  RETURN NEW;
END;
$$;

-- Drop the trigger if it exists
DROP TRIGGER IF EXISTS auto_cleanup_sessions_on_insert ON active_sessions;

-- Create trigger
CREATE TRIGGER auto_cleanup_sessions_on_insert
  BEFORE INSERT ON active_sessions
  FOR EACH STATEMENT
  EXECUTE FUNCTION trigger_cleanup_expired_sessions();
