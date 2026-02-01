/*
  # Correction des colonnes manquantes
  
  1. Problème
    - La colonne `browser_fingerprint` manque dans `active_sessions`
    - La colonne `employee_id` manque dans `profiles`
    - Ces colonnes sont requises par le code mais absentes de la base
  
  2. Modifications
    - Ajouter `browser_fingerprint` à `active_sessions` (NOT NULL avec valeur par défaut)
    - Ajouter `employee_id` à `profiles` (nullable, référence à employees)
    - Recréer la fonction `check_duplicate_session` pour qu'elle utilise browser_fingerprint
  
  3. Sécurité
    - Préserver toutes les données existantes
    - Les index sont créés pour optimiser les performances
*/

-- Ajouter browser_fingerprint à active_sessions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'active_sessions' 
    AND column_name = 'browser_fingerprint'
  ) THEN
    ALTER TABLE active_sessions 
    ADD COLUMN browser_fingerprint text DEFAULT 'unknown' NOT NULL;
    
    -- Créer un index pour améliorer les performances
    CREATE INDEX IF NOT EXISTS idx_active_sessions_browser_fingerprint 
    ON active_sessions(browser_fingerprint);
  END IF;
END $$;

-- Ajouter employee_id à profiles
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND column_name = 'employee_id'
  ) THEN
    ALTER TABLE profiles 
    ADD COLUMN employee_id uuid REFERENCES employees(id) ON DELETE SET NULL;
    
    -- Créer un index pour améliorer les performances
    CREATE INDEX IF NOT EXISTS idx_profiles_employee_id 
    ON profiles(employee_id);
  END IF;
END $$;

-- Recréer la fonction check_duplicate_session pour utiliser browser_fingerprint
CREATE OR REPLACE FUNCTION check_duplicate_session(
  p_user_id uuid,
  p_session_token text,
  p_browser_fingerprint text
)
RETURNS TABLE(has_duplicate boolean, active_session_id uuid, active_browser text) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_session record;
BEGIN
  -- Clean up expired sessions first
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND expires_at < now();

  -- Check for existing active session with different fingerprint
  SELECT id, browser_fingerprint INTO v_existing_session
  FROM active_sessions
  WHERE user_id = p_user_id
    AND session_token != p_session_token
    AND browser_fingerprint != p_browser_fingerprint
    AND expires_at > now()
  LIMIT 1;

  IF v_existing_session.id IS NOT NULL THEN
    RETURN QUERY SELECT true, v_existing_session.id, v_existing_session.browser_fingerprint;
  ELSE
    RETURN QUERY SELECT false, NULL::uuid, NULL::text;
  END IF;
END;
$$;

-- Recréer la fonction upsert_user_session pour utiliser browser_fingerprint
CREATE OR REPLACE FUNCTION upsert_user_session(
  p_user_id uuid,
  p_session_token text,
  p_browser_fingerprint text,
  p_ip_address text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_id uuid;
  v_company_id uuid;
BEGIN
  -- Récupérer le company_id de l'utilisateur
  SELECT company_id INTO v_company_id
  FROM profiles
  WHERE id = p_user_id;

  -- Delete old sessions for this user and browser
  DELETE FROM active_sessions
  WHERE user_id = p_user_id
    AND (
      browser_fingerprint = p_browser_fingerprint
      OR expires_at < now()
    );

  -- Create new session
  INSERT INTO active_sessions (
    user_id,
    company_id,
    session_token,
    browser_fingerprint,
    ip_address,
    last_activity,
    expires_at,
    is_active
  ) VALUES (
    p_user_id,
    v_company_id,
    p_session_token,
    p_browser_fingerprint,
    p_ip_address,
    now(),
    now() + interval '10 minutes',
    true
  )
  RETURNING id INTO v_session_id;

  RETURN v_session_id;
END;
$$;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION check_duplicate_session(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION upsert_user_session(uuid, text, text, text) TO authenticated;
