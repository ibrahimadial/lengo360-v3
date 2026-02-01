/*
  # Create Security and Authentication Tables

  1. New Tables
    - `account_lockouts`
      - Tracks failed login attempts and account lockouts
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `failed_attempts` (integer)
      - `locked_until` (timestamptz)
      - `last_attempt_at` (timestamptz)
      
    - `rate_limit_tracking`
      - Tracks API rate limits per user/IP
      - `id` (uuid, primary key)
      - `identifier` (text, could be user_id or IP)
      - `endpoint` (text)
      - `request_count` (integer)
      - `window_start` (timestamptz)
      
    - `encrypted_secrets`
      - Stores encrypted sensitive data
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `key_name` (text)
      - `encrypted_value` (text)
      - `encryption_version` (text)
      
    - `secure_otps`
      - Stores one-time passwords for verification
      - `id` (uuid, primary key)
      - `user_id` (uuid)
      - `otp_code` (text)
      - `otp_type` (text)
      - `expires_at` (timestamptz)
      - `verified` (boolean)
      
    - `secret_access_log`
      - Logs access to sensitive data
      - `id` (uuid, primary key)
      - `user_id` (uuid)
      - `secret_id` (uuid)
      - `action` (text)
      - `accessed_at` (timestamptz)
      
    - `suspicious_activity_log`
      - Logs suspicious activities
      - `id` (uuid, primary key)
      - `user_id` (uuid)
      - `activity_type` (text)
      - `details` (jsonb)
      - `ip_address` (text)
      - `severity` (text)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for secure access
*/

-- Account Lockouts
CREATE TABLE IF NOT EXISTS account_lockouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  failed_attempts integer DEFAULT 0,
  locked_until timestamptz,
  last_attempt_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE account_lockouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own lockout status"
  ON account_lockouts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Rate Limit Tracking
CREATE TABLE IF NOT EXISTS rate_limit_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier text NOT NULL,
  endpoint text NOT NULL,
  request_count integer DEFAULT 1,
  window_start timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE rate_limit_tracking ENABLE ROW LEVEL SECURITY;

-- Encrypted Secrets
CREATE TABLE IF NOT EXISTS encrypted_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  key_name text NOT NULL,
  encrypted_value text NOT NULL,
  encryption_version text DEFAULT 'v1',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, key_name)
);

ALTER TABLE encrypted_secrets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company admins can manage secrets"
  ON encrypted_secrets FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Secure OTPs
CREATE TABLE IF NOT EXISTS secure_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  otp_code text NOT NULL,
  otp_type text NOT NULL,
  expires_at timestamptz NOT NULL,
  verified boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE secure_otps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own OTPs"
  ON secure_otps FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Secret Access Log
CREATE TABLE IF NOT EXISTS secret_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  secret_id uuid REFERENCES encrypted_secrets(id) ON DELETE CASCADE,
  action text NOT NULL,
  accessed_at timestamptz DEFAULT now()
);

ALTER TABLE secret_access_log ENABLE ROW LEVEL SECURITY;

-- Suspicious Activity Log
CREATE TABLE IF NOT EXISTS suspicious_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  activity_type text NOT NULL,
  details jsonb,
  ip_address text,
  severity text DEFAULT 'medium',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE suspicious_activity_log ENABLE ROW LEVEL SECURITY;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_account_lockouts_user_id ON account_lockouts(user_id);
CREATE INDEX IF NOT EXISTS idx_rate_limit_identifier ON rate_limit_tracking(identifier, endpoint);
CREATE INDEX IF NOT EXISTS idx_encrypted_secrets_company ON encrypted_secrets(company_id);
CREATE INDEX IF NOT EXISTS idx_secure_otps_user_id ON secure_otps(user_id);
CREATE INDEX IF NOT EXISTS idx_secret_access_log_user ON secret_access_log(user_id);
CREATE INDEX IF NOT EXISTS idx_suspicious_activity_user ON suspicious_activity_log(user_id);