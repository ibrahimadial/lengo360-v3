/*
  # Correction de la fonction upsert_user_session
  
  1. Supprime l'ancienne fonction
  2. Recrée la fonction sans la colonne is_active
  3. Utilise get_user_company_id_safe pour éviter la récursion RLS
  
  ## Changements
  
  - DROP puis CREATE de upsert_user_session
  - Supprime la référence à is_active
*/

-- Supprimer l'ancienne fonction
DROP FUNCTION IF EXISTS upsert_user_session(UUID, TEXT, TEXT, TEXT);

-- Recréer la fonction sans is_active
CREATE OR REPLACE FUNCTION upsert_user_session(
  p_user_id UUID,
  p_session_token TEXT,
  p_browser_fingerprint TEXT,
  p_ip_address TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_id UUID;
  v_company_id UUID;
BEGIN
  -- Récupérer le company_id de l'utilisateur avec la fonction sécurisée
  v_company_id := get_user_company_id_safe(p_user_id);

  -- Supprimer les anciennes sessions pour cet utilisateur et ce navigateur
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND (
      browser_fingerprint = p_browser_fingerprint
      OR expires_at < now()
    );

  -- Créer une nouvelle session (sans is_active)
  INSERT INTO active_sessions (
    user_id,
    company_id,
    session_token,
    browser_fingerprint,
    ip_address,
    last_activity,
    expires_at
  ) VALUES (
    p_user_id,
    v_company_id,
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

COMMENT ON FUNCTION upsert_user_session IS 'Crée ou met à jour une session utilisateur sans déclencher RLS';
