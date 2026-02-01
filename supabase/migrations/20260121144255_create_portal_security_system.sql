/*
  # Système de sécurité avancé pour le portail admin

  1. Nouvelles Tables
    - `portal_admin_sessions` - Gestion des sessions avec JWT tokens
    - `portal_admin_permissions` - Permissions granulaires par rôle
    - `portal_security_events` - Logs de sécurité détaillés
    - `portal_ip_whitelist` - Liste blanche d'IPs autorisées
    - `portal_rate_limits` - Limitation des requêtes
    - `portal_failed_attempts` - Tentatives de connexion échouées

  2. Sécurité
    - Authentification par tokens JWT avec expiration
    - Rate limiting par IP et par utilisateur
    - IP whitelisting optionnel
    - Détection d'anomalies
    - Audit logs complets
    - 2FA obligatoire pour super admins
*/

-- Table des sessions actives avec tokens JWT
CREATE TABLE IF NOT EXISTS portal_admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES platform_admin_credentials(id) ON DELETE CASCADE,
  session_token text UNIQUE NOT NULL,
  refresh_token text UNIQUE,
  ip_address text NOT NULL,
  user_agent text,
  fingerprint text,
  expires_at timestamptz NOT NULL,
  refresh_expires_at timestamptz,
  is_active boolean DEFAULT true,
  last_activity timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_portal_sessions_admin_id ON portal_admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_portal_sessions_token ON portal_admin_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_portal_sessions_active ON portal_admin_sessions(is_active, expires_at);

-- Table des permissions granulaires
CREATE TABLE IF NOT EXISTS portal_admin_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL,
  resource text NOT NULL,
  action text NOT NULL,
  allowed boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(role, resource, action)
);

CREATE INDEX IF NOT EXISTS idx_portal_permissions_role ON portal_admin_permissions(role);

-- Insérer les permissions par défaut
INSERT INTO portal_admin_permissions (role, resource, action, allowed) VALUES
-- Super Admin - tout accès
('super_admin', '*', '*', true),

-- Admin général
('admin', 'companies', 'read', true),
('admin', 'companies', 'update', true),
('admin', 'users', 'read', true),
('admin', 'users', 'update', true),
('admin', 'subscriptions', 'read', true),
('admin', 'subscriptions', 'update', true),
('admin', 'tickets', 'read', true),
('admin', 'tickets', 'update', true),
('admin', 'blog', 'read', true),
('admin', 'blog', 'create', true),
('admin', 'blog', 'update', true),
('admin', 'settings', 'read', true),

-- Finance
('finance', 'subscriptions', 'read', true),
('finance', 'subscriptions', 'update', true),
('finance', 'invoices', 'read', true),
('finance', 'payments', 'read', true),
('finance', 'expenses', 'read', true),
('finance', 'expenses', 'create', true),

-- Account Manager
('account_manager', 'companies', 'read', true),
('account_manager', 'tickets', 'read', true),
('account_manager', 'tickets', 'update', true),
('account_manager', 'communication', 'read', true),
('account_manager', 'communication', 'create', true)
ON CONFLICT (role, resource, action) DO NOTHING;

-- Table des événements de sécurité
CREATE TABLE IF NOT EXISTS portal_security_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES platform_admin_credentials(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  ip_address text,
  user_agent text,
  resource text,
  action text,
  details jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_events_admin ON portal_security_events(admin_id);
CREATE INDEX IF NOT EXISTS idx_security_events_type ON portal_security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_severity ON portal_security_events(severity);
CREATE INDEX IF NOT EXISTS idx_security_events_created ON portal_security_events(created_at);

-- Table de whitelist IP (optionnelle)
CREATE TABLE IF NOT EXISTS portal_ip_whitelist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text UNIQUE NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES platform_admin_credentials(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ip_whitelist_active ON portal_ip_whitelist(is_active);

-- Table de rate limiting
CREATE TABLE IF NOT EXISTS portal_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier text NOT NULL,
  identifier_type text NOT NULL CHECK (identifier_type IN ('ip', 'admin_id', 'session')),
  endpoint text NOT NULL,
  request_count integer DEFAULT 1,
  window_start timestamptz DEFAULT now(),
  blocked_until timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(identifier, endpoint, window_start)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_identifier ON portal_rate_limits(identifier, endpoint);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON portal_rate_limits(window_start);

-- Table des tentatives échouées
CREATE TABLE IF NOT EXISTS portal_failed_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL,
  ip_address text NOT NULL,
  user_agent text,
  attempt_type text NOT NULL CHECK (attempt_type IN ('login', 'api_call', 'invalid_token')),
  reason text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_failed_attempts_username ON portal_failed_attempts(username);
CREATE INDEX IF NOT EXISTS idx_failed_attempts_ip ON portal_failed_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_failed_attempts_created ON portal_failed_attempts(created_at);

-- Fonction pour vérifier les permissions
CREATE OR REPLACE FUNCTION check_portal_admin_permission(
  p_admin_id uuid,
  p_resource text,
  p_action text
)
RETURNS boolean AS $$
DECLARE
  v_role text;
  v_allowed boolean;
BEGIN
  -- Récupérer le rôle de l'admin
  SELECT role INTO v_role
  FROM platform_admin_credentials
  WHERE id = p_admin_id AND is_active = true;

  IF v_role IS NULL THEN
    RETURN false;
  END IF;

  -- Super admin a tous les droits
  IF v_role = 'super_admin' THEN
    RETURN true;
  END IF;

  -- Vérifier les permissions spécifiques
  SELECT allowed INTO v_allowed
  FROM portal_admin_permissions
  WHERE role = v_role
    AND (resource = p_resource OR resource = '*')
    AND (action = p_action OR action = '*')
  ORDER BY 
    CASE WHEN resource = '*' THEN 1 ELSE 0 END,
    CASE WHEN action = '*' THEN 1 ELSE 0 END
  LIMIT 1;

  RETURN COALESCE(v_allowed, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour nettoyer les sessions expirées
CREATE OR REPLACE FUNCTION cleanup_expired_portal_sessions()
RETURNS void AS $$
BEGIN
  -- Désactiver les sessions expirées
  UPDATE portal_admin_sessions
  SET is_active = false
  WHERE expires_at < now() AND is_active = true;

  -- Log l'événement
  INSERT INTO portal_security_events (event_type, severity, details)
  VALUES ('session_cleanup', 'info', jsonb_build_object(
    'cleaned_count', (SELECT COUNT(*) FROM portal_admin_sessions WHERE is_active = false AND expires_at < now())
  ));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier le rate limit
CREATE OR REPLACE FUNCTION check_portal_rate_limit(
  p_identifier text,
  p_identifier_type text,
  p_endpoint text,
  p_max_requests integer DEFAULT 100,
  p_window_minutes integer DEFAULT 1
)
RETURNS boolean AS $$
DECLARE
  v_count integer;
  v_blocked_until timestamptz;
BEGIN
  -- Vérifier si bloqué
  SELECT blocked_until INTO v_blocked_until
  FROM portal_rate_limits
  WHERE identifier = p_identifier
    AND endpoint = p_endpoint
    AND blocked_until > now()
  LIMIT 1;

  IF v_blocked_until IS NOT NULL THEN
    RETURN false;
  END IF;

  -- Compter les requêtes dans la fenêtre
  SELECT COUNT(*) INTO v_count
  FROM portal_rate_limits
  WHERE identifier = p_identifier
    AND endpoint = p_endpoint
    AND window_start > now() - (p_window_minutes || ' minutes')::interval;

  IF v_count >= p_max_requests THEN
    -- Bloquer pour 15 minutes
    INSERT INTO portal_rate_limits (identifier, identifier_type, endpoint, blocked_until)
    VALUES (p_identifier, p_identifier_type, p_endpoint, now() + interval '15 minutes')
    ON CONFLICT (identifier, endpoint, window_start) DO UPDATE
    SET blocked_until = now() + interval '15 minutes';

    -- Log l'événement
    INSERT INTO portal_security_events (event_type, severity, ip_address, resource, details)
    VALUES ('rate_limit_exceeded', 'warning', p_identifier, p_endpoint, jsonb_build_object(
      'requests', v_count,
      'max_allowed', p_max_requests
    ));

    RETURN false;
  END IF;

  -- Enregistrer la requête
  INSERT INTO portal_rate_limits (identifier, identifier_type, endpoint, request_count)
  VALUES (p_identifier, p_identifier_type, p_endpoint, 1)
  ON CONFLICT (identifier, endpoint, window_start) DO UPDATE
  SET request_count = portal_rate_limits.request_count + 1;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour enregistrer un événement de sécurité
CREATE OR REPLACE FUNCTION log_portal_security_event(
  p_admin_id uuid,
  p_event_type text,
  p_severity text,
  p_ip_address text,
  p_user_agent text,
  p_resource text,
  p_action text,
  p_details jsonb
)
RETURNS void AS $$
BEGIN
  INSERT INTO portal_security_events (
    admin_id, event_type, severity, ip_address, user_agent, resource, action, details
  ) VALUES (
    p_admin_id, p_event_type, p_severity, p_ip_address, p_user_agent, p_resource, p_action, p_details
  );

  -- Si événement critique, désactiver l'admin
  IF p_severity = 'critical' THEN
    UPDATE platform_admin_credentials
    SET is_active = false
    WHERE id = p_admin_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier l'IP whitelist
CREATE OR REPLACE FUNCTION check_portal_ip_whitelist(p_ip_address text)
RETURNS boolean AS $$
DECLARE
  v_whitelist_enabled boolean;
  v_ip_allowed boolean;
BEGIN
  -- Vérifier si le whitelist est activé (s'il y a des IPs enregistrées)
  SELECT EXISTS(SELECT 1 FROM portal_ip_whitelist WHERE is_active = true) INTO v_whitelist_enabled;

  -- Si pas de whitelist, autoriser
  IF NOT v_whitelist_enabled THEN
    RETURN true;
  END IF;

  -- Vérifier si l'IP est dans la whitelist
  SELECT EXISTS(
    SELECT 1 FROM portal_ip_whitelist 
    WHERE ip_address = p_ip_address AND is_active = true
  ) INTO v_ip_allowed;

  RETURN v_ip_allowed;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour nettoyer les vieilles données
CREATE OR REPLACE FUNCTION cleanup_old_security_data()
RETURNS void AS $$
BEGIN
  -- Supprimer les événements de sécurité de plus de 90 jours
  DELETE FROM portal_security_events WHERE created_at < now() - interval '90 days';
  
  -- Supprimer les tentatives échouées de plus de 30 jours
  DELETE FROM portal_failed_attempts WHERE created_at < now() - interval '30 days';
  
  -- Supprimer les rate limits de plus de 7 jours
  DELETE FROM portal_rate_limits WHERE window_start < now() - interval '7 days';
  
  -- Supprimer les sessions inactives de plus de 7 jours
  DELETE FROM portal_admin_sessions WHERE is_active = false AND created_at < now() - interval '7 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Désactiver RLS sur les tables de sécurité (gérées par les Edge Functions)
ALTER TABLE portal_admin_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE portal_admin_permissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE portal_security_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE portal_ip_whitelist DISABLE ROW LEVEL SECURITY;
ALTER TABLE portal_rate_limits DISABLE ROW LEVEL SECURITY;
ALTER TABLE portal_failed_attempts DISABLE ROW LEVEL SECURITY;

-- Créer un job pour nettoyer automatiquement (à exécuter périodiquement)
COMMENT ON FUNCTION cleanup_old_security_data() IS 'À exécuter quotidiennement via cron job ou pg_cron';
COMMENT ON FUNCTION cleanup_expired_portal_sessions() IS 'À exécuter toutes les heures via cron job ou pg_cron';
