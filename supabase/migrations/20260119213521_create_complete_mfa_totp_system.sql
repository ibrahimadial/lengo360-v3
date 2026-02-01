/*
  # Système MFA/TOTP Complet - Conformité PCI DSS 8.2.4, 8.3.1
  
  ## Vue d'ensemble
  Système d'authentification multi-facteurs complet avec:
  - TOTP (Time-based One-Time Password) - Google Authenticator, Authy
  - Recovery codes de secours (usage unique)
  - SMS/Email comme fallback
  - Obligation MFA pour admins plateforme
  - Historique et auditing complet
  
  ## Tables créées
  1. user_mfa_settings - Configuration MFA par utilisateur
  2. user_totp_secrets - Secrets TOTP chiffrés
  3. user_recovery_codes - Codes de récupération
  4. mfa_verification_attempts - Historique des tentatives
  
  ## Conformité
  - PCI DSS 8.2.4: MFA pour tous les accès administrateurs
  - PCI DSS 8.3.1: MFA obligatoire avant accès aux données sensibles
  - ISO 27001 A.9.4.2: Authentification sécurisée des utilisateurs
*/

-- ============================================================================
-- 1. CONFIGURATION MFA PAR UTILISATEUR
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_mfa_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- Types de MFA activés
  totp_enabled boolean DEFAULT false,
  sms_enabled boolean DEFAULT false,
  email_enabled boolean DEFAULT false,
  
  -- MFA obligatoire (pour admins)
  is_required boolean DEFAULT false,
  required_reason text, -- Ex: "Platform Administrator"
  
  -- Préférences
  preferred_method text CHECK (preferred_method IN ('totp', 'sms', 'email')),
  backup_method text CHECK (backup_method IN ('totp', 'sms', 'email', 'recovery_code')),
  
  -- Téléphone pour SMS (chiffré)
  phone_number text,
  phone_verified boolean DEFAULT false,
  phone_verified_at timestamptz,
  
  -- Email pour codes (différent de l'email principal si voulu)
  backup_email text,
  backup_email_verified boolean DEFAULT false,
  backup_email_verified_at timestamptz,
  
  -- Statut
  setup_completed boolean DEFAULT false,
  last_verified_at timestamptz,
  verification_count integer DEFAULT 0,
  
  -- Métadonnées
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  UNIQUE(user_id)
);

-- ============================================================================
-- 2. SECRETS TOTP (CHIFFRÉS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_totp_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- Secret TOTP chiffré (AES-256)
  encrypted_secret text NOT NULL,
  encryption_key_version integer DEFAULT 1,
  
  -- QR Code (pour setup initial)
  qr_code_url text,
  
  -- Configuration TOTP
  algorithm text DEFAULT 'SHA1' CHECK (algorithm IN ('SHA1', 'SHA256', 'SHA512')),
  digits integer DEFAULT 6 CHECK (digits IN (6, 8)),
  period integer DEFAULT 30, -- Secondes
  
  -- Métadonnées
  issuer text DEFAULT 'Lengo360',
  account_name text, -- Email de l'utilisateur
  
  -- Statut
  is_active boolean DEFAULT true,
  verified_at timestamptz,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  UNIQUE(user_id)
);

-- ============================================================================
-- 3. CODES DE RÉCUPÉRATION
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_recovery_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- Code de récupération (haché)
  code_hash text NOT NULL,
  code_hint text, -- Ex: "ab12****" (4 premiers caractères)
  
  -- Usage
  is_used boolean DEFAULT false,
  used_at timestamptz,
  used_from_ip text,
  used_user_agent text,
  
  -- Métadonnées
  generated_at timestamptz DEFAULT now(),
  expires_at timestamptz DEFAULT (now() + interval '1 year'),
  
  created_at timestamptz DEFAULT now()
);

-- Index pour recherche rapide
CREATE INDEX idx_recovery_codes_user_id ON user_recovery_codes(user_id, is_used);
CREATE INDEX idx_recovery_codes_hash ON user_recovery_codes(code_hash) WHERE is_used = false;

-- ============================================================================
-- 4. HISTORIQUE DES TENTATIVES MFA
-- ============================================================================
CREATE TABLE IF NOT EXISTS mfa_verification_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- Méthode utilisée
  method text NOT NULL CHECK (method IN ('totp', 'sms', 'email', 'recovery_code')),
  
  -- Résultat
  success boolean NOT NULL,
  failure_reason text, -- Ex: "Invalid code", "Expired", "Rate limited"
  
  -- Contexte
  ip_address text,
  user_agent text,
  country_code text,
  city text,
  
  -- Risk scoring
  risk_score integer CHECK (risk_score >= 0 AND risk_score <= 100),
  risk_factors jsonb, -- Ex: {"new_device": true, "unusual_location": true}
  
  -- Métadonnées
  attempted_at timestamptz DEFAULT now(),
  
  -- Index pour détection d'anomalies
  is_suspicious boolean DEFAULT false,
  suspicious_reason text
);

-- Index pour analyse de sécurité
CREATE INDEX idx_mfa_attempts_user_time ON mfa_verification_attempts(user_id, attempted_at DESC);
CREATE INDEX idx_mfa_attempts_suspicious ON mfa_verification_attempts(is_suspicious) WHERE is_suspicious = true;
CREATE INDEX idx_mfa_attempts_failures ON mfa_verification_attempts(user_id, success, attempted_at) WHERE success = false;

-- ============================================================================
-- 5. TRIGGERS ET FONCTIONS
-- ============================================================================

-- Trigger pour updated_at
CREATE TRIGGER set_updated_at_user_mfa_settings
  BEFORE UPDATE ON user_mfa_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_user_totp_secrets
  BEFORE UPDATE ON user_totp_secrets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 6. FONCTION: Vérifier si MFA est requis
-- ============================================================================
CREATE OR REPLACE FUNCTION is_mfa_required(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_required boolean;
  v_is_admin boolean;
BEGIN
  -- Vérifier si l'utilisateur est admin plateforme
  SELECT EXISTS (
    SELECT 1 FROM platform_admins pa
    INNER JOIN auth.users u ON u.email = pa.email
    WHERE u.id = p_user_id AND pa.is_active = true
  ) INTO v_is_admin;
  
  -- Si admin, MFA OBLIGATOIRE
  IF v_is_admin THEN
    RETURN true;
  END IF;
  
  -- Sinon, vérifier la configuration utilisateur
  SELECT COALESCE(is_required, false)
  INTO v_is_required
  FROM user_mfa_settings
  WHERE user_id = p_user_id;
  
  RETURN COALESCE(v_is_required, false);
END;
$$;

-- ============================================================================
-- 7. FONCTION: Vérifier si MFA est configuré
-- ============================================================================
CREATE OR REPLACE FUNCTION is_mfa_configured(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_configured boolean;
BEGIN
  SELECT setup_completed
  INTO v_is_configured
  FROM user_mfa_settings
  WHERE user_id = p_user_id;
  
  RETURN COALESCE(v_is_configured, false);
END;
$$;

-- ============================================================================
-- 8. FONCTION: Générer codes de récupération
-- ============================================================================
CREATE OR REPLACE FUNCTION generate_recovery_codes(
  p_user_id uuid,
  p_count integer DEFAULT 10
)
RETURNS TABLE(code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text;
  v_code_hash text;
  v_hint text;
  i integer;
BEGIN
  -- Désactiver les anciens codes
  UPDATE user_recovery_codes
  SET is_used = true,
      used_at = now()
  WHERE user_id = p_user_id
    AND is_used = false;
  
  -- Générer nouveaux codes
  FOR i IN 1..p_count LOOP
    -- Générer code aléatoire (format: XXXX-XXXX-XXXX-XXXX)
    v_code := UPPER(
      substring(md5(random()::text) from 1 for 4) || '-' ||
      substring(md5(random()::text) from 1 for 4) || '-' ||
      substring(md5(random()::text) from 1 for 4) || '-' ||
      substring(md5(random()::text) from 1 for 4)
    );
    
    -- Créer hash du code
    v_code_hash := encode(digest(v_code, 'sha256'), 'hex');
    
    -- Créer hint (4 premiers caractères)
    v_hint := substring(v_code from 1 for 4) || '****';
    
    -- Insérer dans la table
    INSERT INTO user_recovery_codes (
      user_id,
      code_hash,
      code_hint
    ) VALUES (
      p_user_id,
      v_code_hash,
      v_hint
    );
    
    -- Retourner le code (SEULEMENT lors de la génération!)
    RETURN QUERY SELECT v_code;
  END LOOP;
END;
$$;

-- ============================================================================
-- 9. FONCTION: Vérifier code de récupération
-- ============================================================================
CREATE OR REPLACE FUNCTION verify_recovery_code(
  p_user_id uuid,
  p_code text,
  p_ip_address text DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code_hash text;
  v_recovery_id uuid;
  v_success boolean;
BEGIN
  -- Créer hash du code fourni
  v_code_hash := encode(digest(p_code, 'sha256'), 'hex');
  
  -- Chercher le code
  SELECT id INTO v_recovery_id
  FROM user_recovery_codes
  WHERE user_id = p_user_id
    AND code_hash = v_code_hash
    AND is_used = false
    AND expires_at > now();
  
  IF v_recovery_id IS NOT NULL THEN
    -- Marquer comme utilisé
    UPDATE user_recovery_codes
    SET is_used = true,
        used_at = now(),
        used_from_ip = p_ip_address,
        used_user_agent = p_user_agent
    WHERE id = v_recovery_id;
    
    -- Mettre à jour dernière vérification MFA
    UPDATE user_mfa_settings
    SET last_verified_at = now(),
        verification_count = verification_count + 1,
        updated_at = now()
    WHERE user_id = p_user_id;
    
    v_success := true;
  ELSE
    v_success := false;
  END IF;
  
  -- Logger la tentative
  INSERT INTO mfa_verification_attempts (
    user_id,
    method,
    success,
    failure_reason,
    ip_address,
    user_agent
  ) VALUES (
    p_user_id,
    'recovery_code',
    v_success,
    CASE WHEN NOT v_success THEN 'Invalid or expired code' ELSE NULL END,
    p_ip_address,
    p_user_agent
  );
  
  RETURN v_success;
END;
$$;

-- ============================================================================
-- 10. FONCTION: Activer MFA automatiquement pour admins
-- ============================================================================
CREATE OR REPLACE FUNCTION auto_enable_mfa_for_admins()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Si nouvel admin activé ou rôle changé vers admin
  IF (TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.role != NEW.role)) 
     AND NEW.is_active = true 
     AND NEW.role IN ('super_admin', 'admin') THEN
    
    -- Trouver user_id depuis email
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = NEW.email;
    
    IF v_user_id IS NOT NULL THEN
      -- Créer ou mettre à jour configuration MFA
      INSERT INTO user_mfa_settings (
        user_id,
        is_required,
        required_reason,
        preferred_method
      ) VALUES (
        v_user_id,
        true,
        'Platform Administrator - MFA Required by PCI DSS 8.2.4',
        'totp'
      )
      ON CONFLICT (user_id) DO UPDATE
      SET is_required = true,
          required_reason = 'Platform Administrator - MFA Required by PCI DSS 8.2.4',
          updated_at = now();
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger pour activer MFA automatiquement pour admins
DROP TRIGGER IF EXISTS auto_enable_mfa_for_platform_admins ON platform_admins;
CREATE TRIGGER auto_enable_mfa_for_platform_admins
  AFTER INSERT OR UPDATE ON platform_admins
  FOR EACH ROW
  EXECUTE FUNCTION auto_enable_mfa_for_admins();

-- ============================================================================
-- 11. RLS POLICIES
-- ============================================================================

-- user_mfa_settings
ALTER TABLE user_mfa_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own MFA" ON user_mfa_settings;
CREATE POLICY "Users manage own MFA"
  ON user_mfa_settings
  FOR ALL
  USING (user_id = auth.uid());

-- user_totp_secrets
ALTER TABLE user_totp_secrets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own TOTP" ON user_totp_secrets;
CREATE POLICY "Users manage own TOTP"
  ON user_totp_secrets
  FOR ALL
  USING (user_id = auth.uid());

-- user_recovery_codes
ALTER TABLE user_recovery_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own codes" ON user_recovery_codes;
CREATE POLICY "Users view own codes"
  ON user_recovery_codes
  FOR SELECT
  USING (user_id = auth.uid());

-- mfa_verification_attempts (lecture seule pour utilisateurs)
ALTER TABLE mfa_verification_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own attempts" ON mfa_verification_attempts;
DROP POLICY IF EXISTS "Admins view all attempts" ON mfa_verification_attempts;

CREATE POLICY "Users view own attempts"
  ON mfa_verification_attempts
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Admins view all attempts"
  ON mfa_verification_attempts
  FOR SELECT
  USING (is_platform_admin());

-- ============================================================================
-- 12. ACTIVER MFA POUR TOUS LES ADMINS EXISTANTS
-- ============================================================================
DO $$
DECLARE
  v_admin RECORD;
  v_user_id uuid;
BEGIN
  FOR v_admin IN 
    SELECT email FROM platform_admins WHERE is_active = true
  LOOP
    -- Trouver user_id
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = v_admin.email;
    
    IF v_user_id IS NOT NULL THEN
      -- Créer configuration MFA
      INSERT INTO user_mfa_settings (
        user_id,
        is_required,
        required_reason,
        preferred_method
      ) VALUES (
        v_user_id,
        true,
        'Platform Administrator - MFA Required by PCI DSS 8.2.4',
        'totp'
      )
      ON CONFLICT (user_id) DO UPDATE
      SET is_required = true,
          required_reason = 'Platform Administrator - MFA Required by PCI DSS 8.2.4',
          updated_at = now();
    END IF;
  END LOOP;
END $$;

-- ============================================================================
-- 13. INDEX POUR PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_mfa_settings_user_id ON user_mfa_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_mfa_settings_required ON user_mfa_settings(is_required) WHERE is_required = true;
CREATE INDEX IF NOT EXISTS idx_totp_secrets_user_id ON user_totp_secrets(user_id, is_active);
