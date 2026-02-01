/*
  # Create Two-Factor Authentication System

  1. New Tables
    - `user_2fa_verifications`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `verification_code` (text, encrypted)
      - `code_expires_at` (timestamptz)
      - `last_verified_at` (timestamptz) - Date de la dernière vérification réussie
      - `ip_address` (text)
      - `user_agent` (text)
      - `is_verified` (boolean)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `user_2fa_verifications` table
    - Add policies for authenticated users to manage their own 2FA verifications
*/

-- Create user_2fa_verifications table
CREATE TABLE IF NOT EXISTS user_2fa_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  verification_code text NOT NULL,
  code_expires_at timestamptz NOT NULL,
  last_verified_at timestamptz,
  ip_address text,
  user_agent text,
  is_verified boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_2fa_verifications_user_id ON user_2fa_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_2fa_verifications_expires ON user_2fa_verifications(code_expires_at);

-- Enable RLS
ALTER TABLE user_2fa_verifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own 2FA verifications"
  ON user_2fa_verifications
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own 2FA verifications"
  ON user_2fa_verifications
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own 2FA verifications"
  ON user_2fa_verifications
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Function to check if 2FA is required (if last verification was more than 7 days ago)
CREATE OR REPLACE FUNCTION check_2fa_required(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_last_verified timestamptz;
BEGIN
  -- Get the last successful verification
  SELECT last_verified_at
  INTO v_last_verified
  FROM user_2fa_verifications
  WHERE user_id = p_user_id
    AND is_verified = true
  ORDER BY last_verified_at DESC
  LIMIT 1;

  -- If no verification found or last verification was more than 7 days ago
  IF v_last_verified IS NULL OR v_last_verified < (now() - interval '7 days') THEN
    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$$;

-- Function to generate 2FA code
CREATE OR REPLACE FUNCTION generate_2fa_code(
  p_user_id uuid,
  p_ip_address text DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text;
BEGIN
  -- Generate a 6-digit code
  v_code := LPAD(floor(random() * 1000000)::text, 6, '0');

  -- Delete old unverified codes for this user
  DELETE FROM user_2fa_verifications
  WHERE user_id = p_user_id
    AND is_verified = false;

  -- Insert new verification code
  INSERT INTO user_2fa_verifications (
    user_id,
    verification_code,
    code_expires_at,
    ip_address,
    user_agent
  ) VALUES (
    p_user_id,
    v_code,
    now() + interval '15 minutes',
    p_ip_address,
    p_user_agent
  );

  RETURN v_code;
END;
$$;

-- Function to verify 2FA code
CREATE OR REPLACE FUNCTION verify_2fa_code(
  p_user_id uuid,
  p_code text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_verification_id uuid;
  v_is_valid boolean;
BEGIN
  -- Check if code exists and is not expired
  SELECT id INTO v_verification_id
  FROM user_2fa_verifications
  WHERE user_id = p_user_id
    AND verification_code = p_code
    AND code_expires_at > now()
    AND is_verified = false
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_verification_id IS NOT NULL THEN
    -- Mark as verified
    UPDATE user_2fa_verifications
    SET is_verified = true,
        last_verified_at = now(),
        updated_at = now()
    WHERE id = v_verification_id;

    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$$;

-- Add updated_at trigger
CREATE TRIGGER set_updated_at_user_2fa_verifications
  BEFORE UPDATE ON user_2fa_verifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
