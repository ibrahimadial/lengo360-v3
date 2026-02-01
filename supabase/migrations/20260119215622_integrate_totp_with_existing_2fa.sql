/*
  # Intégration TOTP/MFA avec le système 2FA existant

  1. Modifications
    - Mise à jour de check_2fa_required pour inclure TOTP
    - Création de fonction pour déterminer le type de 2FA
    - Compatibilité avec le flux existant

  2. Sécurité
    - Priorité donnée à TOTP si activé
    - Fallback sur l'ancien système email 2FA
*/

-- Fonction pour déterminer le type de 2FA requis
CREATE OR REPLACE FUNCTION get_2fa_type(p_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_totp_enabled boolean;
  v_email_2fa_required boolean;
BEGIN
  -- Vérifier si TOTP est activé
  SELECT totp_enabled INTO v_totp_enabled
  FROM user_mfa_settings
  WHERE user_id = p_user_id;

  IF v_totp_enabled = true THEN
    RETURN 'totp';
  END IF;

  -- Vérifier si c'est un admin plateforme (2FA obligatoire par email)
  SELECT EXISTS (
    SELECT 1 FROM platform_admins WHERE id = p_user_id
  ) INTO v_email_2fa_required;

  IF v_email_2fa_required THEN
    RETURN 'email';
  END IF;

  RETURN 'none';
END;
$$;

-- Mettre à jour check_2fa_required pour inclure TOTP
CREATE OR REPLACE FUNCTION check_2fa_required(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_2fa_type text;
BEGIN
  v_2fa_type := get_2fa_type(p_user_id);
  RETURN v_2fa_type != 'none';
END;
$$;

-- Fonction pour vérifier si MFA est configuré
CREATE OR REPLACE FUNCTION is_mfa_configured(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_totp_verified boolean;
BEGIN
  SELECT is_verified INTO v_totp_verified
  FROM user_totp_secrets
  WHERE user_id = p_user_id;

  RETURN COALESCE(v_totp_verified, false);
END;
$$;

-- Fonction pour activer MFA obligatoire pour les admins plateforme
CREATE OR REPLACE FUNCTION enforce_platform_admin_mfa()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Si un admin plateforme est créé et n'a pas de paramètres MFA
  INSERT INTO user_mfa_settings (user_id, totp_enabled)
  VALUES (NEW.id, false)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Créer le trigger pour les nouveaux admins plateforme
DROP TRIGGER IF EXISTS enforce_platform_admin_mfa_trigger ON platform_admins;
CREATE TRIGGER enforce_platform_admin_mfa_trigger
  AFTER INSERT ON platform_admins
  FOR EACH ROW
  EXECUTE FUNCTION enforce_platform_admin_mfa();
