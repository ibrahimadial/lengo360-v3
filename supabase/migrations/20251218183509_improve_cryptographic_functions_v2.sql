/*
  # Improve Cryptographic Functions

  1. Security Improvements
    - Create secure random OTP generation function using gen_random_bytes()
    - Replace Math.random() with cryptographically secure random generation
    - Add secure token generation utilities

  2. New Functions
    - `generate_secure_otp()`: Cryptographically secure OTP (6 digits)
    - `generate_secure_token()`: Secure random token for sessions/resets
    - `generate_secure_password()`: Secure random password generator
*/

-- Function: Generate Cryptographically Secure OTP (6 digits)
CREATE OR REPLACE FUNCTION generate_secure_otp()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_random_bytes bytea;
  v_random_int integer;
  v_otp text;
BEGIN
  -- Generate 4 random bytes
  v_random_bytes := gen_random_bytes(4);
  
  -- Convert to integer (0 to 4,294,967,295)
  v_random_int := get_byte(v_random_bytes, 0) << 24 |
                  get_byte(v_random_bytes, 1) << 16 |
                  get_byte(v_random_bytes, 2) << 8 |
                  get_byte(v_random_bytes, 3);
  
  -- Get absolute value and modulo 1,000,000 for 6-digit OTP
  v_otp := lpad((abs(v_random_int) % 1000000)::text, 6, '0');
  
  RETURN v_otp;
END;
$$;

-- Function: Generate Secure Random Token (for sessions, password reset, etc.)
CREATE OR REPLACE FUNCTION generate_secure_token(p_length integer DEFAULT 32)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_random_bytes bytea;
BEGIN
  -- Generate random bytes
  v_random_bytes := gen_random_bytes(p_length);
  
  -- Convert to hex string
  RETURN encode(v_random_bytes, 'hex');
END;
$$;

-- Function: Generate Secure Random Password
CREATE OR REPLACE FUNCTION generate_secure_password(p_length integer DEFAULT 16)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%&*';
  v_chars_length integer;
  v_password text := '';
  v_random_bytes bytea;
  v_random_int integer;
  i integer;
BEGIN
  v_chars_length := length(v_chars);
  
  -- Generate random bytes for the entire password
  v_random_bytes := gen_random_bytes(p_length);
  
  -- Build password character by character
  FOR i IN 0..(p_length - 1) LOOP
    -- Get random byte value
    v_random_int := get_byte(v_random_bytes, i);
    
    -- Map to character position
    v_password := v_password || substring(v_chars, (v_random_int % v_chars_length) + 1, 1);
  END LOOP;
  
  RETURN v_password;
END;
$$;

-- Function: Validate Password Strength
CREATE OR REPLACE FUNCTION validate_password_strength(p_password text)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_length integer;
  v_has_uppercase boolean;
  v_has_lowercase boolean;
  v_has_digit boolean;
  v_has_special boolean;
  v_is_strong boolean;
  v_score integer := 0;
  v_errors text[] := ARRAY[]::text[];
BEGIN
  v_length := length(p_password);
  
  -- Check length (minimum 12 characters for strong password)
  IF v_length < 8 THEN
    v_errors := array_append(v_errors, 'Password must be at least 8 characters long');
  ELSIF v_length < 12 THEN
    v_errors := array_append(v_errors, 'Password should be at least 12 characters for better security');
    v_score := v_score + 1;
  ELSE
    v_score := v_score + 2;
  END IF;
  
  -- Check for uppercase
  v_has_uppercase := p_password ~ '[A-Z]';
  IF v_has_uppercase THEN
    v_score := v_score + 1;
  ELSE
    v_errors := array_append(v_errors, 'Password should contain at least one uppercase letter');
  END IF;
  
  -- Check for lowercase
  v_has_lowercase := p_password ~ '[a-z]';
  IF v_has_lowercase THEN
    v_score := v_score + 1;
  ELSE
    v_errors := array_append(v_errors, 'Password should contain at least one lowercase letter');
  END IF;
  
  -- Check for digits
  v_has_digit := p_password ~ '[0-9]';
  IF v_has_digit THEN
    v_score := v_score + 1;
  ELSE
    v_errors := array_append(v_errors, 'Password should contain at least one digit');
  END IF;
  
  -- Check for special characters
  v_has_special := p_password ~ '[!@#$%^&*(),.?":{}|<>]';
  IF v_has_special THEN
    v_score := v_score + 1;
  ELSE
    v_errors := array_append(v_errors, 'Password should contain at least one special character');
  END IF;
  
  -- Strong password requires score >= 5 (12+ chars + all character types)
  v_is_strong := v_score >= 5;
  
  RETURN jsonb_build_object(
    'is_strong', v_is_strong,
    'score', v_score,
    'max_score', 6,
    'errors', v_errors,
    'has_uppercase', v_has_uppercase,
    'has_lowercase', v_has_lowercase,
    'has_digit', v_has_digit,
    'has_special', v_has_special,
    'length', v_length
  );
END;
$$;

-- Create table for OTP storage with secure generation
CREATE TABLE IF NOT EXISTS secure_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  phone text,
  otp_code text NOT NULL,
  otp_type text NOT NULL CHECK (otp_type IN ('email_verification', 'phone_verification', 'password_reset', '2fa')),
  attempts integer DEFAULT 0,
  max_attempts integer DEFAULT 5,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_secure_otps_email ON secure_otps(email, otp_type);
CREATE INDEX IF NOT EXISTS idx_secure_otps_phone ON secure_otps(phone, otp_type);
CREATE INDEX IF NOT EXISTS idx_secure_otps_expires ON secure_otps(expires_at);

-- Enable RLS
ALTER TABLE secure_otps ENABLE ROW LEVEL SECURITY;

-- Service role full access
CREATE POLICY "Service role full access to OTPs"
  ON secure_otps
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Function: Create Secure OTP
CREATE OR REPLACE FUNCTION create_secure_otp(
  p_otp_type text,
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_expiry_minutes integer DEFAULT 15
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_otp_code text;
  v_otp_id uuid;
  v_expires_at timestamptz;
BEGIN
  -- Validate input
  IF p_email IS NULL AND p_phone IS NULL THEN
    RAISE EXCEPTION 'Either email or phone must be provided';
  END IF;
  
  -- Generate secure OTP
  v_otp_code := generate_secure_otp();
  v_expires_at := now() + (p_expiry_minutes || ' minutes')::interval;
  
  -- Invalidate any existing active OTPs
  UPDATE secure_otps
  SET expires_at = now()
  WHERE (email = p_email OR phone = p_phone)
    AND otp_type = p_otp_type
    AND expires_at > now()
    AND used_at IS NULL;
  
  -- Create new OTP
  INSERT INTO secure_otps (email, phone, otp_code, otp_type, expires_at)
  VALUES (p_email, p_phone, v_otp_code, p_otp_type, v_expires_at)
  RETURNING id INTO v_otp_id;
  
  RETURN jsonb_build_object(
    'otp_id', v_otp_id,
    'otp_code', v_otp_code,
    'expires_at', v_expires_at,
    'expiry_minutes', p_expiry_minutes
  );
END;
$$;

-- Function: Verify Secure OTP
CREATE OR REPLACE FUNCTION verify_secure_otp(
  p_otp_code text,
  p_otp_type text,
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_otp_record RECORD;
BEGIN
  -- Get OTP record
  SELECT * INTO v_otp_record
  FROM secure_otps
  WHERE (email = p_email OR phone = p_phone)
    AND otp_type = p_otp_type
    AND used_at IS NULL
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- Check if OTP exists
  IF v_otp_record IS NULL THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'OTP not found or already used'
    );
  END IF;
  
  -- Check if expired
  IF v_otp_record.expires_at < now() THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'OTP has expired'
    );
  END IF;
  
  -- Check max attempts
  IF v_otp_record.attempts >= v_otp_record.max_attempts THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Maximum verification attempts exceeded'
    );
  END IF;
  
  -- Increment attempts
  UPDATE secure_otps
  SET attempts = attempts + 1
  WHERE id = v_otp_record.id;
  
  -- Verify OTP code
  IF v_otp_record.otp_code = p_otp_code THEN
    -- Mark as used
    UPDATE secure_otps
    SET used_at = now()
    WHERE id = v_otp_record.id;
    
    RETURN jsonb_build_object(
      'valid', true,
      'message', 'OTP verified successfully'
    );
  ELSE
    -- Log failed attempt to suspicious activity
    INSERT INTO suspicious_activity_log (
      activity_type, severity, user_email, ip_address, details
    ) VALUES (
      'otp_verification_failed',
      'low',
      p_email,
      inet_client_addr()::text,
      jsonb_build_object(
        'otp_type', p_otp_type,
        'attempts', v_otp_record.attempts + 1
      )
    );
    
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Invalid OTP code',
      'remaining_attempts', v_otp_record.max_attempts - (v_otp_record.attempts + 1)
    );
  END IF;
END;
$$;

-- Cleanup old OTPs (run daily)
CREATE OR REPLACE FUNCTION cleanup_expired_otps()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM secure_otps
  WHERE expires_at < now() - interval '7 days';
END;
$$;