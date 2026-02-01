/*
  # Correction complète de la fonction create_company_for_user
  
  Correction de tous les problèmes identifiés lors de l'audit :
  - Ajout de created_by dans workplace_teams et workplace_channels
  - Meilleure gestion des erreurs
  - Vérification de l'existence de l'utilisateur
  - Gestion des contraintes UNIQUE sur workplace_teams
  
  ## Changements
  
  - Ajoute created_by lors de la création des teams et channels
  - Gère mieux les cas d'erreur
  - Retourne des messages d'erreur détaillés
*/

-- Supprimer la fonction existante
DROP FUNCTION IF EXISTS create_company_for_user(uuid, text, text, text, text, text, text, text, text, text) CASCADE;

-- Créer la version corrigée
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
  v_general_team_id UUID;
  v_general_channel_id UUID;
  v_email TEXT;
  v_profile_exists BOOLEAN;
BEGIN
  -- Vérifier que l'utilisateur existe
  SELECT EXISTS(SELECT 1 FROM auth.users WHERE id = p_user_id) INTO v_profile_exists;
  IF NOT v_profile_exists THEN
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

  -- Créer l'entreprise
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
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de la création de l''entreprise: ' || SQLERRM
    );
  END;

  -- Mettre à jour le profil utilisateur
  BEGIN
    UPDATE profiles
    SET 
      company_id = v_company_id,
      first_name = COALESCE(NULLIF(p_first_name, ''), first_name),
      last_name = COALESCE(NULLIF(p_last_name, ''), last_name),
      phone = COALESCE(NULLIF(p_phone, ''), phone),
      civilite = COALESCE(NULLIF(p_civilite, ''), civilite)
    WHERE id = p_user_id;
  EXCEPTION WHEN OTHERS THEN
    -- Supprimer l'entreprise créée en cas d'erreur
    DELETE FROM companies WHERE id = v_company_id;
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de la mise à jour du profil: ' || SQLERRM
    );
  END;

  -- Créer l'équipe générale Workplace avec created_by
  BEGIN
    INSERT INTO workplace_teams (company_id, name, description, created_by)
    VALUES (
      v_company_id,
      'Général',
      'Équipe principale de l''entreprise',
      p_user_id
    )
    RETURNING id INTO v_general_team_id;
  EXCEPTION WHEN unique_violation THEN
    -- Si l'équipe existe déjà, la récupérer
    SELECT id INTO v_general_team_id 
    FROM workplace_teams 
    WHERE company_id = v_company_id AND name = 'Général'
    LIMIT 1;
    
    IF v_general_team_id IS NULL THEN
      RETURN json_build_object(
        'success', false,
        'error', 'Erreur lors de la création de l''équipe Workplace'
      );
    END IF;
  WHEN OTHERS THEN
    DELETE FROM companies WHERE id = v_company_id;
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de la création de l''équipe: ' || SQLERRM
    );
  END;

  -- Ajouter l'utilisateur à l'équipe générale
  BEGIN
    INSERT INTO workplace_team_members (team_id, user_id, role)
    VALUES (v_general_team_id, p_user_id, 'admin')
    ON CONFLICT (team_id, user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de l''ajout à l''équipe: ' || SQLERRM
    );
  END;

  -- Créer le canal général avec created_by
  BEGIN
    INSERT INTO workplace_channels (company_id, team_id, name, description, type, created_by)
    VALUES (
      v_company_id,
      v_general_team_id,
      'général',
      'Canal de discussion générale',
      'public',
      p_user_id
    )
    RETURNING id INTO v_general_channel_id;
  EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de la création du canal: ' || SQLERRM
    );
  END;

  -- Ajouter l'utilisateur au canal général
  BEGIN
    INSERT INTO workplace_channel_members (channel_id, user_id)
    VALUES (v_general_channel_id, p_user_id)
    ON CONFLICT (channel_id, user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de l''ajout au canal: ' || SQLERRM
    );
  END;

  -- Retourner le résultat de succès
  RETURN json_build_object(
    'success', true,
    'company_id', v_company_id
  );
  
EXCEPTION
  WHEN OTHERS THEN
    -- Nettoyer en cas d'erreur globale
    IF v_company_id IS NOT NULL THEN
      DELETE FROM companies WHERE id = v_company_id;
    END IF;
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur inattendue: ' || SQLERRM
    );
END;
$$;

COMMENT ON FUNCTION create_company_for_user IS 'Crée une entreprise et configure le profil utilisateur avec workplace (version robuste avec gestion d''erreurs complète)';
