/*
  # Assigner automatiquement super_admin au créateur de l'entreprise
  
  Met à jour la fonction create_company_for_user pour attribuer
  automatiquement le rôle 'super_admin' au premier utilisateur
  qui crée l'entreprise.
*/

-- Supprimer la fonction existante
DROP FUNCTION IF EXISTS create_company_for_user(uuid, text, text, text, text, text, text, text, text, text) CASCADE;

-- Créer la version avec attribution du rôle super_admin
CREATE OR REPLACE FUNCTION create_company_for_user(
  p_user_id UUID,
  p_company_name TEXT,
  p_business_type TEXT,
  p_address TEXT DEFAULT '',
  p_full_name TEXT DEFAULT '',
  p_phone TEXT DEFAULT '',
  p_business_sector TEXT DEFAULT NULL,
  p_civilite TEXT DEFAULT NULL,
  p_first_name TEXT DEFAULT NULL,
  p_last_name TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id UUID;
  v_email TEXT;
  v_profile_exists BOOLEAN;
  v_general_team_id UUID;
  v_general_channel_id UUID;
BEGIN
  -- Vérifier que l'utilisateur existe
  SELECT EXISTS(SELECT 1 FROM auth.users WHERE id = p_user_id) INTO v_profile_exists;
  IF NOT v_profile_exists THEN
    -- Nettoyer les données résiduelles
    DELETE FROM email_verifications WHERE user_id = p_user_id;
    DELETE FROM active_sessions WHERE user_id = p_user_id;
    DELETE FROM profiles WHERE id = p_user_id;
    
    RETURN json_build_object(
      'success', false,
      'error', 'L''utilisateur n''existe pas'
    );
  END IF;

  -- Vérifier si l'utilisateur a déjà une entreprise
  SELECT company_id INTO v_company_id FROM profiles WHERE id = p_user_id;
  IF v_company_id IS NOT NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'L''utilisateur a déjà une entreprise'
    );
  END IF;

  -- Récupérer l'email de l'utilisateur
  SELECT email INTO v_email FROM profiles WHERE id = p_user_id;
  
  IF v_email IS NULL THEN
    SELECT email INTO v_email FROM auth.users WHERE id = p_user_id;
  END IF;

  -- Créer l'entreprise (les triggers vont automatiquement créer les équipes et canaux)
  BEGIN
    INSERT INTO companies (
      name,
      business_type,
      email,
      phone,
      address,
      country,
      currency,
      business_sector
    )
    VALUES (
      p_company_name,
      p_business_type,
      COALESCE(v_email, ''),
      NULLIF(p_phone, ''),
      NULLIF(p_address, ''),
      'Guinea',
      'GNF',
      NULLIF(p_business_sector, '')
    )
    RETURNING id INTO v_company_id;
  EXCEPTION WHEN OTHERS THEN
    -- Nettoyer toutes les données en cas d'échec
    DELETE FROM email_verifications WHERE user_id = p_user_id;
    DELETE FROM active_sessions WHERE user_id = p_user_id;
    DELETE FROM profiles WHERE id = p_user_id;
    DELETE FROM auth.users WHERE id = p_user_id;
    
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de la création de l''entreprise: ' || SQLERRM
    );
  END;

  -- Mettre à jour le profil utilisateur ET attribuer le rôle super_admin
  BEGIN
    UPDATE profiles
    SET 
      company_id = v_company_id,
      role = 'super_admin', -- Attribuer super_admin au créateur de l'entreprise
      first_name = COALESCE(NULLIF(p_first_name, ''), first_name),
      last_name = COALESCE(NULLIF(p_last_name, ''), last_name),
      phone = COALESCE(NULLIF(p_phone, ''), phone),
      civilite = COALESCE(NULLIF(p_civilite, ''), civilite)
    WHERE id = p_user_id;
  EXCEPTION WHEN OTHERS THEN
    -- Supprimer l'entreprise et nettoyer tout
    DELETE FROM companies WHERE id = v_company_id;
    DELETE FROM email_verifications WHERE user_id = p_user_id;
    DELETE FROM active_sessions WHERE user_id = p_user_id;
    DELETE FROM profiles WHERE id = p_user_id;
    DELETE FROM auth.users WHERE id = p_user_id;
    
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de la mise à jour du profil: ' || SQLERRM
    );
  END;

  -- Les triggers ont créé les équipes, récupérer l'équipe générale
  SELECT id INTO v_general_team_id
  FROM workplace_teams
  WHERE company_id = v_company_id 
    AND (name ILIKE '%général%' OR name = 'Équipe Générale')
  ORDER BY created_at DESC
  LIMIT 1;

  -- Ajouter l'utilisateur à l'équipe générale si elle existe
  IF v_general_team_id IS NOT NULL THEN
    BEGIN
      INSERT INTO workplace_team_members (team_id, user_id, role)
      VALUES (v_general_team_id, p_user_id, 'admin')
      ON CONFLICT (team_id, user_id) DO UPDATE SET role = 'admin';
    EXCEPTION WHEN OTHERS THEN
      -- Ne pas échouer si l'ajout à l'équipe échoue
      NULL;
    END;

    -- Récupérer un canal de l'équipe générale
    SELECT id INTO v_general_channel_id
    FROM workplace_channels
    WHERE team_id = v_general_team_id
    ORDER BY created_at ASC
    LIMIT 1;

    -- Ajouter l'utilisateur au canal si trouvé
    IF v_general_channel_id IS NOT NULL THEN
      BEGIN
        INSERT INTO workplace_channel_members (channel_id, user_id)
        VALUES (v_general_channel_id, p_user_id)
        ON CONFLICT (channel_id, user_id) DO NOTHING;
      EXCEPTION WHEN OTHERS THEN
        -- Ne pas échouer si l'ajout au canal échoue
        NULL;
      END;
    END IF;
  END IF;

  -- Retourner le résultat de succès
  RETURN json_build_object(
    'success', true,
    'company_id', v_company_id
  );
  
EXCEPTION
  WHEN OTHERS THEN
    -- Nettoyer TOUT en cas d'erreur globale
    IF v_company_id IS NOT NULL THEN
      DELETE FROM companies WHERE id = v_company_id;
    END IF;
    DELETE FROM email_verifications WHERE user_id = p_user_id;
    DELETE FROM active_sessions WHERE user_id = p_user_id;
    DELETE FROM profiles WHERE id = p_user_id;
    DELETE FROM auth.users WHERE id = p_user_id;
    
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur inattendue: ' || SQLERRM
    );
END;
$$;

COMMENT ON FUNCTION create_company_for_user IS 'Crée une entreprise et assigne automatiquement le rôle super_admin au créateur';
