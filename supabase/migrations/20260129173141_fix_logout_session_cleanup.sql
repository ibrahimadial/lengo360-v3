/*
  # Fix Logout Session Cleanup

  1. Changes
    - Améliore terminate_session pour supprimer toutes les sessions de l'utilisateur
    - Améliore check_duplicate_session pour ignorer les sessions terminées
    - Ajoute un nettoyage immédiat lors du logout

  ## Problème résolu
  - Lorsqu'un utilisateur se déconnecte puis se reconnecte rapidement,
    il ne devrait plus voir le message de session active
*/

-- Améliorer la fonction terminate_session pour nettoyer toutes les sessions de l'utilisateur
CREATE OR REPLACE FUNCTION terminate_session(
  p_session_token text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
  v_browser_fingerprint text;
BEGIN
  -- Récupérer l'user_id et browser_fingerprint de la session à terminer
  SELECT user_id, browser_fingerprint INTO v_user_id, v_browser_fingerprint
  FROM active_sessions
  WHERE session_token = p_session_token;

  -- Si la session existe, supprimer toutes les sessions de cet utilisateur sur ce navigateur
  IF v_user_id IS NOT NULL THEN
    DELETE FROM active_sessions
    WHERE user_id = v_user_id
      AND browser_fingerprint = v_browser_fingerprint;

    RETURN TRUE;
  END IF;

  -- Si pas de session trouvée, supprimer quand même par token
  DELETE FROM active_sessions
  WHERE session_token = p_session_token;

  RETURN FOUND;
END;
$$;

-- Améliorer check_duplicate_session pour mieux nettoyer les sessions expirées
CREATE OR REPLACE FUNCTION check_duplicate_session(
  p_user_id uuid,
  p_session_token text,
  p_browser_fingerprint text
)
RETURNS TABLE(has_duplicate boolean, active_session_id uuid, active_browser text)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_existing_session record;
BEGIN
  -- Nettoyer TOUTES les sessions expirées ou inactives
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND (
      expires_at < now()
      OR last_activity < now() - interval '15 minutes'
    );

  -- Supprimer aussi les anciennes sessions du même navigateur
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND browser_fingerprint = p_browser_fingerprint
    AND session_token != p_session_token;

  -- Vérifier s'il existe une session active sur un AUTRE navigateur
  SELECT id, browser_fingerprint INTO v_existing_session
  FROM active_sessions
  WHERE user_id = p_user_id
    AND session_token != p_session_token
    AND browser_fingerprint != p_browser_fingerprint
    AND expires_at > now()
    AND last_activity > now() - interval '1 minute'
  LIMIT 1;

  IF v_existing_session.id IS NOT NULL THEN
    RETURN QUERY SELECT true, v_existing_session.id, v_existing_session.browser_fingerprint;
  ELSE
    RETURN QUERY SELECT false, NULL::uuid, NULL::text;
  END IF;
END;
$$;

-- Améliorer upsert_user_session pour mieux gérer les sessions
CREATE OR REPLACE FUNCTION upsert_user_session(
  p_user_id uuid,
  p_session_token text,
  p_browser_fingerprint text,
  p_ip_address text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_session_id uuid;
BEGIN
  -- Supprimer TOUTES les anciennes sessions de cet utilisateur sur ce navigateur
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND browser_fingerprint = p_browser_fingerprint;

  -- Supprimer aussi les sessions expirées ou inactives
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND (
      expires_at < now()
      OR last_activity < now() - interval '15 minutes'
    );

  -- Créer la nouvelle session
  INSERT INTO active_sessions (
    user_id,
    session_token,
    browser_fingerprint,
    ip_address,
    last_activity,
    expires_at
  ) VALUES (
    p_user_id,
    p_session_token,
    p_browser_fingerprint,
    p_ip_address,
    now(),
    now() + interval '10 minutes'
  )
  RETURNING id INTO v_session_id;

  RETURN v_session_id;
END;
$$;

-- Commentaires
COMMENT ON FUNCTION terminate_session IS 'Termine toutes les sessions de l''utilisateur sur le navigateur actuel';
COMMENT ON FUNCTION check_duplicate_session IS 'Vérifie les sessions dupliquées après nettoyage des sessions du même navigateur';
COMMENT ON FUNCTION upsert_user_session IS 'Crée une session après nettoyage complet des anciennes sessions';