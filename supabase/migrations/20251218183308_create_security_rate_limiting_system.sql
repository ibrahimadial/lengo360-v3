/*
  # Security System: Rate Limiting & Account Lockout

  1. New Tables
    - `rate_limit_tracking`
      - Track API requests per IP/user/endpoint
      - Used for rate limiting enforcement

    - `account_lockouts`
      - Track failed login attempts
      - Implement account lockout after 5 attempts
      - 30-minute lockout duration

    - `suspicious_activity_log`
      - Track suspicious activities
      - Alert hooks for anomaly detection

  2. Security Features
    - Rate limiting: 50 requests/hour per IP for auth endpoints
    - Account lockout: 5 failed attempts = 30-minute ban
    - Automatic unlock after cooldown period
    - IP-based tracking for bruteforce detection

  3. Functions
    - `check_rate_limit()`: Validate if request is within limits
    - `record_failed_login()`: Track failed login attempts
    - `check_account_lockout()`: Verify if account is locked
    - `unlock_account()`: Manual unlock function
*/

-- Rate Limit Tracking Table
CREATE TABLE IF NOT EXISTS rate_limit_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  request_count integer DEFAULT 1,
  window_start timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_ip_endpoint
  ON rate_limit_tracking(ip_address, endpoint, window_start);
CREATE INDEX IF NOT EXISTS idx_rate_limit_user
  ON rate_limit_tracking(user_id, endpoint, window_start);
CREATE INDEX IF NOT EXISTS idx_rate_limit_created
  ON rate_limit_tracking(created_at);

-- Account Lockout Table
CREATE TABLE IF NOT EXISTS account_lockouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email text NOT NULL UNIQUE,
  failed_attempts integer DEFAULT 1,
  last_failed_attempt timestamptz DEFAULT now(),
  locked_until timestamptz,
  locked_at timestamptz,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lockout_email ON account_lockouts(user_email);
CREATE INDEX IF NOT EXISTS idx_lockout_locked_until ON account_lockouts(locked_until);
CREATE INDEX IF NOT EXISTS idx_lockout_ip ON account_lockouts(ip_address);

-- Suspicious Activity Log
CREATE TABLE IF NOT EXISTS suspicious_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_type text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  user_email text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address text NOT NULL,
  user_agent text,
  endpoint text,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_suspicious_activity_type ON suspicious_activity_log(activity_type);
CREATE INDEX IF NOT EXISTS idx_suspicious_severity ON suspicious_activity_log(severity);
CREATE INDEX IF NOT EXISTS idx_suspicious_ip ON suspicious_activity_log(ip_address);
CREATE INDEX IF NOT EXISTS idx_suspicious_created ON suspicious_activity_log(created_at);
CREATE INDEX IF NOT EXISTS idx_suspicious_user ON suspicious_activity_log(user_id);

-- Enable RLS
ALTER TABLE rate_limit_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_lockouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE suspicious_activity_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rate_limit_tracking (service role only)
CREATE POLICY "Service role full access to rate limits"
  ON rate_limit_tracking
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- RLS Policies for account_lockouts (service role only)
CREATE POLICY "Service role full access to lockouts"
  ON account_lockouts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- RLS Policies for suspicious_activity_log (service role only)
CREATE POLICY "Service role full access to suspicious logs"
  ON suspicious_activity_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Platform admins can view suspicious activity
CREATE POLICY "Platform admins can view suspicious activity"
  ON suspicious_activity_log
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE id = auth.uid()
    )
  );

-- Function: Check Rate Limit
CREATE OR REPLACE FUNCTION check_rate_limit(
  p_ip_address text,
  p_user_id uuid,
  p_endpoint text,
  p_max_requests integer DEFAULT 50,
  p_window_minutes integer DEFAULT 60
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_window_start timestamptz;
  v_request_count integer;
  v_rate_limit_id uuid;
  v_is_allowed boolean;
BEGIN
  v_window_start := now() - (p_window_minutes || ' minutes')::interval;

  -- Clean old entries (older than 24 hours)
  DELETE FROM rate_limit_tracking
  WHERE created_at < now() - interval '24 hours';

  -- Get current request count within window
  SELECT id, request_count
  INTO v_rate_limit_id, v_request_count
  FROM rate_limit_tracking
  WHERE ip_address = p_ip_address
    AND endpoint = p_endpoint
    AND window_start >= v_window_start
  ORDER BY window_start DESC
  LIMIT 1;

  -- Check if within limit
  IF v_request_count IS NULL THEN
    -- First request in window
    INSERT INTO rate_limit_tracking (ip_address, user_id, endpoint, request_count, window_start)
    VALUES (p_ip_address, p_user_id, p_endpoint, 1, now())
    RETURNING id INTO v_rate_limit_id;

    v_is_allowed := true;
    v_request_count := 1;
  ELSIF v_request_count >= p_max_requests THEN
    -- Rate limit exceeded
    v_is_allowed := false;

    -- Log suspicious activity
    INSERT INTO suspicious_activity_log (
      activity_type, severity, user_id, ip_address, endpoint, details
    ) VALUES (
      'rate_limit_exceeded',
      'medium',
      p_user_id,
      p_ip_address,
      p_endpoint,
      jsonb_build_object(
        'request_count', v_request_count,
        'limit', p_max_requests,
        'window_minutes', p_window_minutes
      )
    );
  ELSE
    -- Increment counter
    UPDATE rate_limit_tracking
    SET request_count = request_count + 1,
        updated_at = now()
    WHERE id = v_rate_limit_id;

    v_is_allowed := true;
    v_request_count := v_request_count + 1;
  END IF;

  RETURN jsonb_build_object(
    'allowed', v_is_allowed,
    'current_count', v_request_count,
    'limit', p_max_requests,
    'window_minutes', p_window_minutes
  );
END;
$$;

-- Function: Record Failed Login
CREATE OR REPLACE FUNCTION record_failed_login(
  p_email text,
  p_ip_address text,
  p_user_agent text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_lockout_record RECORD;
  v_failed_attempts integer;
  v_is_locked boolean := false;
  v_locked_until timestamptz;
  v_lockout_duration interval := interval '30 minutes';
  v_max_attempts integer := 5;
BEGIN
  -- Get or create lockout record
  SELECT * INTO v_lockout_record
  FROM account_lockouts
  WHERE user_email = p_email;

  IF v_lockout_record IS NULL THEN
    -- First failed attempt
    INSERT INTO account_lockouts (
      user_email, failed_attempts, ip_address, user_agent
    ) VALUES (
      p_email, 1, p_ip_address, p_user_agent
    )
    RETURNING failed_attempts INTO v_failed_attempts;
  ELSE
    -- Check if currently locked
    IF v_lockout_record.locked_until IS NOT NULL
       AND v_lockout_record.locked_until > now() THEN
      -- Still locked
      RETURN jsonb_build_object(
        'locked', true,
        'locked_until', v_lockout_record.locked_until,
        'failed_attempts', v_lockout_record.failed_attempts,
        'message', 'Account temporarily locked. Try again after ' || v_lockout_record.locked_until::text
      );
    END IF;

    -- Check if lockout expired, reset counter
    IF v_lockout_record.locked_until IS NOT NULL
       AND v_lockout_record.locked_until <= now() THEN
      -- Lockout expired, reset
      UPDATE account_lockouts
      SET failed_attempts = 1,
          last_failed_attempt = now(),
          locked_until = NULL,
          locked_at = NULL,
          ip_address = p_ip_address,
          user_agent = p_user_agent,
          updated_at = now()
      WHERE user_email = p_email
      RETURNING failed_attempts INTO v_failed_attempts;
    ELSE
      -- Increment attempts
      UPDATE account_lockouts
      SET failed_attempts = failed_attempts + 1,
          last_failed_attempt = now(),
          ip_address = p_ip_address,
          user_agent = p_user_agent,
          updated_at = now()
      WHERE user_email = p_email
      RETURNING failed_attempts INTO v_failed_attempts;
    END IF;
  END IF;

  -- Check if should lock account
  IF v_failed_attempts >= v_max_attempts THEN
    v_locked_until := now() + v_lockout_duration;
    v_is_locked := true;

    UPDATE account_lockouts
    SET locked_until = v_locked_until,
        locked_at = now()
    WHERE user_email = p_email;

    -- Log suspicious activity
    INSERT INTO suspicious_activity_log (
      activity_type, severity, user_email, ip_address, user_agent, details
    ) VALUES (
      'account_locked',
      'high',
      p_email,
      p_ip_address,
      p_user_agent,
      jsonb_build_object(
        'failed_attempts', v_failed_attempts,
        'locked_until', v_locked_until
      )
    );
  END IF;

  RETURN jsonb_build_object(
    'locked', v_is_locked,
    'locked_until', v_locked_until,
    'failed_attempts', v_failed_attempts,
    'max_attempts', v_max_attempts,
    'remaining_attempts', GREATEST(0, v_max_attempts - v_failed_attempts),
    'message', CASE
      WHEN v_is_locked THEN 'Account locked due to too many failed attempts'
      ELSE 'Failed login attempt recorded'
    END
  );
END;
$$;

-- Function: Check Account Lockout
CREATE OR REPLACE FUNCTION check_account_lockout(p_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_lockout_record RECORD;
BEGIN
  SELECT * INTO v_lockout_record
  FROM account_lockouts
  WHERE user_email = p_email;

  IF v_lockout_record IS NULL THEN
    RETURN jsonb_build_object('locked', false);
  END IF;

  -- Check if locked
  IF v_lockout_record.locked_until IS NOT NULL
     AND v_lockout_record.locked_until > now() THEN
    RETURN jsonb_build_object(
      'locked', true,
      'locked_until', v_lockout_record.locked_until,
      'failed_attempts', v_lockout_record.failed_attempts,
      'minutes_remaining', EXTRACT(EPOCH FROM (v_lockout_record.locked_until - now())) / 60
    );
  END IF;

  RETURN jsonb_build_object(
    'locked', false,
    'failed_attempts', v_lockout_record.failed_attempts
  );
END;
$$;

-- Function: Unlock Account (Admin)
CREATE OR REPLACE FUNCTION unlock_account(p_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only platform admins can unlock
  IF NOT EXISTS (SELECT 1 FROM platform_admins WHERE id = auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Only platform admins can unlock accounts';
  END IF;

  DELETE FROM account_lockouts
  WHERE user_email = p_email;

  -- Log admin action
  INSERT INTO suspicious_activity_log (
    activity_type, severity, user_email, user_id, details
  ) VALUES (
    'account_unlocked_by_admin',
    'low',
    p_email,
    auth.uid(),
    jsonb_build_object('unlocked_by', auth.uid())
  );
END;
$$;

-- Function: Clear Successful Login Attempts
CREATE OR REPLACE FUNCTION clear_failed_login_attempts(p_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM account_lockouts
  WHERE user_email = p_email;
END;
$$;

-- Cleanup job: Remove old rate limit entries (run daily)
CREATE OR REPLACE FUNCTION cleanup_old_security_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete rate limit entries older than 24 hours
  DELETE FROM rate_limit_tracking
  WHERE created_at < now() - interval '24 hours';

  -- Delete unlocked account lockout records older than 7 days
  DELETE FROM account_lockouts
  WHERE locked_until IS NULL
    AND updated_at < now() - interval '7 days';

  -- Archive suspicious activity logs older than 90 days (optional)
  -- DELETE FROM suspicious_activity_log
  -- WHERE created_at < now() - interval '90 days';
END;
$$;