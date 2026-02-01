/*
  # Système de Chiffrement des Secrets - PCI DSS 3.5.1
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Clés de chiffrement
CREATE TABLE IF NOT EXISTS encryption_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version integer NOT NULL UNIQUE,
  encrypted_key text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- 2. Secrets chiffrés
CREATE TABLE IF NOT EXISTS encrypted_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_name text NOT NULL,
  secret_type text NOT NULL,
  service_name text NOT NULL,
  encrypted_value text NOT NULL,
  initialization_vector text NOT NULL,
  is_active boolean DEFAULT true,
  last_used_at timestamptz,
  usage_count integer DEFAULT 0,
  created_by text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(secret_name, service_name)
);

-- 3. Logs d'accès
CREATE TABLE IF NOT EXISTS secret_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_id uuid,
  secret_name text NOT NULL,
  action text NOT NULL,
  success boolean NOT NULL,
  accessed_by uuid,
  accessed_at timestamptz DEFAULT now()
);

CREATE INDEX idx_secret_logs ON secret_access_logs(accessed_at DESC);

-- 4. Fonction encrypt
CREATE OR REPLACE FUNCTION encrypt_secret(
  p_name text,
  p_value text,
  p_type text,
  p_service text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_id uuid;
  v_iv text;
BEGIN
  v_iv := encode(gen_random_bytes(16), 'hex');
  
  INSERT INTO encrypted_secrets (
    secret_name, secret_type, service_name,
    encrypted_value, initialization_vector, created_by
  ) VALUES (
    p_name, p_type, p_service,
    encode(pgp_sym_encrypt(p_value, v_iv), 'base64'),
    v_iv,
    (SELECT email FROM auth.users WHERE id = auth.uid())
  )
  ON CONFLICT (secret_name, service_name) DO UPDATE
  SET encrypted_value = encode(pgp_sym_encrypt(p_value, v_iv), 'base64'),
      initialization_vector = v_iv,
      updated_at = now()
  RETURNING id INTO v_id;
  
  INSERT INTO secret_access_logs (secret_id, secret_name, action, success, accessed_by)
  VALUES (v_id, p_name, 'create', true, auth.uid());
  
  RETURN v_id;
END;
$$;

-- 5. Fonction decrypt
CREATE OR REPLACE FUNCTION decrypt_secret(p_name text, p_service text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_secret RECORD;
BEGIN
  SELECT * INTO v_secret
  FROM encrypted_secrets
  WHERE secret_name = p_name AND service_name = p_service AND is_active = true;
  
  IF v_secret.id IS NULL THEN
    INSERT INTO secret_access_logs (secret_name, action, success, accessed_by)
    VALUES (p_name, 'read', false, auth.uid());
    RETURN NULL;
  END IF;
  
  IF NOT is_platform_admin() THEN
    INSERT INTO secret_access_logs (secret_id, secret_name, action, success, accessed_by)
    VALUES (v_secret.id, p_name, 'unauthorized', false, auth.uid());
    RETURN NULL;
  END IF;
  
  UPDATE encrypted_secrets
  SET last_used_at = now(), usage_count = usage_count + 1
  WHERE id = v_secret.id;
  
  INSERT INTO secret_access_logs (secret_id, secret_name, action, success, accessed_by)
  VALUES (v_secret.id, p_name, 'read', true, auth.uid());
  
  RETURN pgp_sym_decrypt(decode(v_secret.encrypted_value, 'base64'), v_secret.initialization_vector);
END;
$$;

-- 6. RLS
ALTER TABLE encryption_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE encrypted_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE secret_access_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "p1" ON encryption_keys;
CREATE POLICY "p1" ON encryption_keys USING (is_platform_admin());

DROP POLICY IF EXISTS "p2" ON encrypted_secrets;
CREATE POLICY "p2" ON encrypted_secrets USING (is_platform_admin());

DROP POLICY IF EXISTS "p3" ON secret_access_logs;
CREATE POLICY "p3" ON secret_access_logs FOR SELECT USING (is_platform_admin());

-- 7. Init
INSERT INTO encryption_keys (version, encrypted_key)
VALUES (1, encode(pgp_sym_encrypt(encode(gen_random_bytes(32), 'hex'), 'MASTER'), 'base64'))
ON CONFLICT (version) DO NOTHING;

-- 8. Triggers
DROP TRIGGER IF EXISTS t1 ON encrypted_secrets;
CREATE TRIGGER t1 BEFORE UPDATE ON encrypted_secrets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
