/*
  # Secrets Encryption System

  1. New Tables
    - `encrypted_secrets`
      - Store encrypted API keys and sensitive data
      - AES-256 encryption using pgcrypto
      - Company-scoped secrets

  2. Security Features
    - Field-level encryption for sensitive data
    - Encryption key rotation support
    - Audit trail for secret access

  3. Functions
    - `encrypt_secret()`: Encrypt sensitive data
    - `decrypt_secret()`: Decrypt with audit logging
    - `rotate_encryption_key()`: Key rotation function
*/

-- Enable pgcrypto extension for encryption
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Encrypted Secrets Table
CREATE TABLE IF NOT EXISTS encrypted_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  secret_type text NOT NULL,
  secret_key text NOT NULL,
  encrypted_value bytea NOT NULL,
  encryption_version integer DEFAULT 1,
  last_accessed timestamptz,
  accessed_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE(company_id, secret_type, secret_key)
);

CREATE INDEX IF NOT EXISTS idx_encrypted_secrets_company ON encrypted_secrets(company_id);
CREATE INDEX IF NOT EXISTS idx_encrypted_secrets_type ON encrypted_secrets(secret_type);
CREATE INDEX IF NOT EXISTS idx_encrypted_secrets_key ON encrypted_secrets(company_id, secret_key);

-- Secret Access Log
CREATE TABLE IF NOT EXISTS secret_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_id uuid REFERENCES encrypted_secrets(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  accessed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  access_type text NOT NULL CHECK (access_type IN ('read', 'write', 'delete')),
  ip_address text,
  user_agent text,
  success boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_secret_access_company ON secret_access_log(company_id);
CREATE INDEX IF NOT EXISTS idx_secret_access_user ON secret_access_log(accessed_by);
CREATE INDEX IF NOT EXISTS idx_secret_access_created ON secret_access_log(created_at);

-- Enable RLS
ALTER TABLE encrypted_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE secret_access_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for encrypted_secrets
CREATE POLICY "Users can manage their company secrets"
  ON encrypted_secrets
  FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Service role full access
CREATE POLICY "Service role full access to secrets"
  ON encrypted_secrets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- RLS Policies for secret_access_log
CREATE POLICY "Users can view their company secret access logs"
  ON secret_access_log
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Service role full access to access logs"
  ON secret_access_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Function: Store Encrypted Secret
CREATE OR REPLACE FUNCTION store_encrypted_secret(
  p_company_id uuid,
  p_secret_type text,
  p_secret_key text,
  p_secret_value text,
  p_encryption_key text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_secret_id uuid;
  v_encrypted_value bytea;
BEGIN
  -- Validate user belongs to company
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND company_id = p_company_id
  ) THEN
    RAISE EXCEPTION 'Unauthorized: User does not belong to this company';
  END IF;

  -- Encrypt the secret using AES-256
  v_encrypted_value := pgp_sym_encrypt(p_secret_value, p_encryption_key, 'cipher-algo=aes256');

  -- Insert or update secret
  INSERT INTO encrypted_secrets (
    company_id, secret_type, secret_key, encrypted_value, created_by
  )
  VALUES (
    p_company_id, p_secret_type, p_secret_key, v_encrypted_value, auth.uid()
  )
  ON CONFLICT (company_id, secret_type, secret_key)
  DO UPDATE SET
    encrypted_value = v_encrypted_value,
    encryption_version = encrypted_secrets.encryption_version + 1,
    updated_at = now()
  RETURNING id INTO v_secret_id;

  -- Log the action
  INSERT INTO secret_access_log (
    secret_id, company_id, accessed_by, access_type
  ) VALUES (
    v_secret_id, p_company_id, auth.uid(), 'write'
  );

  RETURN v_secret_id;
END;
$$;

-- Function: Retrieve Decrypted Secret
CREATE OR REPLACE FUNCTION get_decrypted_secret(
  p_company_id uuid,
  p_secret_type text,
  p_secret_key text,
  p_encryption_key text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_encrypted_value bytea;
  v_decrypted_value text;
  v_secret_id uuid;
BEGIN
  -- Validate user belongs to company
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND company_id = p_company_id
  ) THEN
    RAISE EXCEPTION 'Unauthorized: User does not belong to this company';
  END IF;

  -- Get encrypted secret
  SELECT id, encrypted_value
  INTO v_secret_id, v_encrypted_value
  FROM encrypted_secrets
  WHERE company_id = p_company_id
    AND secret_type = p_secret_type
    AND secret_key = p_secret_key;

  IF v_encrypted_value IS NULL THEN
    RAISE EXCEPTION 'Secret not found';
  END IF;

  -- Decrypt the secret
  v_decrypted_value := pgp_sym_decrypt(v_encrypted_value, p_encryption_key);

  -- Update access tracking
  UPDATE encrypted_secrets
  SET last_accessed = now(),
      accessed_count = accessed_count + 1
  WHERE id = v_secret_id;

  -- Log the access
  INSERT INTO secret_access_log (
    secret_id, company_id, accessed_by, access_type
  ) VALUES (
    v_secret_id, p_company_id, auth.uid(), 'read'
  );

  RETURN v_decrypted_value;
END;
$$;

-- Function: Delete Secret
CREATE OR REPLACE FUNCTION delete_secret(
  p_company_id uuid,
  p_secret_type text,
  p_secret_key text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_secret_id uuid;
BEGIN
  -- Validate user belongs to company
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND company_id = p_company_id
  ) THEN
    RAISE EXCEPTION 'Unauthorized: User does not belong to this company';
  END IF;

  -- Get secret id for logging
  SELECT id INTO v_secret_id
  FROM encrypted_secrets
  WHERE company_id = p_company_id
    AND secret_type = p_secret_type
    AND secret_key = p_secret_key;

  IF v_secret_id IS NULL THEN
    RAISE EXCEPTION 'Secret not found';
  END IF;

  -- Log the deletion
  INSERT INTO secret_access_log (
    secret_id, company_id, accessed_by, access_type
  ) VALUES (
    v_secret_id, p_company_id, auth.uid(), 'delete'
  );

  -- Delete the secret
  DELETE FROM encrypted_secrets
  WHERE id = v_secret_id;
END;
$$;

-- Function: List Company Secrets (metadata only, not values)
CREATE OR REPLACE FUNCTION list_company_secrets(p_company_id uuid)
RETURNS TABLE (
  id uuid,
  secret_type text,
  secret_key text,
  encryption_version integer,
  last_accessed timestamptz,
  accessed_count integer,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validate user belongs to company
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() AND profiles.company_id = p_company_id
  ) THEN
    RAISE EXCEPTION 'Unauthorized: User does not belong to this company';
  END IF;

  RETURN QUERY
  SELECT 
    es.id,
    es.secret_type,
    es.secret_key,
    es.encryption_version,
    es.last_accessed,
    es.accessed_count,
    es.created_at
  FROM encrypted_secrets es
  WHERE es.company_id = p_company_id
  ORDER BY es.created_at DESC;
END;
$$;

-- Function: Rotate Encryption Key (re-encrypt with new key)
CREATE OR REPLACE FUNCTION rotate_secret_encryption(
  p_company_id uuid,
  p_secret_type text,
  p_secret_key text,
  p_old_encryption_key text,
  p_new_encryption_key text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_decrypted_value text;
  v_new_encrypted_value bytea;
  v_secret_id uuid;
BEGIN
  -- Validate user is admin
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
      AND company_id = p_company_id
      AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can rotate encryption keys';
  END IF;

  -- Get and decrypt with old key
  SELECT id, pgp_sym_decrypt(encrypted_value, p_old_encryption_key)
  INTO v_secret_id, v_decrypted_value
  FROM encrypted_secrets
  WHERE company_id = p_company_id
    AND secret_type = p_secret_type
    AND secret_key = p_secret_key;

  IF v_secret_id IS NULL THEN
    RAISE EXCEPTION 'Secret not found';
  END IF;

  -- Re-encrypt with new key
  v_new_encrypted_value := pgp_sym_encrypt(v_decrypted_value, p_new_encryption_key, 'cipher-algo=aes256');

  -- Update secret
  UPDATE encrypted_secrets
  SET encrypted_value = v_new_encrypted_value,
      encryption_version = encryption_version + 1,
      updated_at = now()
  WHERE id = v_secret_id;

  -- Log the rotation
  INSERT INTO secret_access_log (
    secret_id, company_id, accessed_by, access_type
  ) VALUES (
    v_secret_id, p_company_id, auth.uid(), 'write'
  );

  -- Log to suspicious activity (for monitoring)
  INSERT INTO suspicious_activity_log (
    activity_type, severity, user_id, ip_address, details
  ) VALUES (
    'encryption_key_rotated',
    'medium',
    auth.uid(),
    inet_client_addr()::text,
    jsonb_build_object(
      'company_id', p_company_id,
      'secret_type', p_secret_type,
      'secret_key', p_secret_key
    )
  );
END;
$$;