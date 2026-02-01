/*
  # Corriger l'attribution du rôle super_admin pour TOUS les pays

  ## Problème

  La fonction `create_company_for_user` n'attribuait pas le rôle `super_admin`
  dans le profil de l'utilisateur qui crée l'entreprise, quelque soit le pays.

  ## Solution

  Mettre à jour la fonction pour attribuer automatiquement `role = 'super_admin'`
  dans la table profiles pour le créateur de l'entreprise, pour TOUS les pays.

  ## Important

  Cette correction s'applique à tous les pays actifs :
  - Guinée (Guinea)
  - Maroc (Morocco)
  - Sénégal (Senegal)
  - Mali (Mali)
  - Côte d'Ivoire (Ivory Coast)
  - etc.
*/

-- Supprimer toutes les versions existantes de la fonction
DROP FUNCTION IF EXISTS create_company_for_user CASCADE;

-- Créer la version corrigée avec super_admin pour TOUS les pays
CREATE OR REPLACE FUNCTION create_company_for_user(
  p_user_id UUID,
  p_company_name TEXT,
  p_business_type TEXT,
  p_country TEXT DEFAULT 'Guinea',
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
  v_currency TEXT;
  v_country_name TEXT;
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

  -- Récupérer la devise depuis active_countries en fonction du pays
  SELECT currency, name INTO v_currency, v_country_name
  FROM active_countries
  WHERE name = p_country AND is_active = true
  LIMIT 1;

  -- Si le pays n'est pas trouvé dans active_countries, utiliser les valeurs par défaut
  IF v_currency IS NULL THEN
    v_currency := 'GNF';
    v_country_name := COALESCE(p_country, 'Guinea');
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
      v_country_name,
      v_currency,
      NULLIF(p_business_sector, '')
    )
    RETURNING id INTO v_company_id;
  EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de la création de l''entreprise: ' || SQLERRM
    );
  END;

  -- Mettre à jour le profil utilisateur ET ATTRIBUER LE RÔLE SUPER_ADMIN
  BEGIN
    UPDATE profiles
    SET
      company_id = v_company_id,
      role = 'super_admin',
      first_name = COALESCE(NULLIF(p_first_name, ''), first_name),
      last_name = COALESCE(NULLIF(p_last_name, ''), last_name),
      phone = COALESCE(NULLIF(p_phone, ''), phone),
      civilite = COALESCE(NULLIF(p_civilite, ''), civilite)
    WHERE id = p_user_id;
  EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur lors de la mise à jour du profil: ' || SQLERRM
    );
  END;

  -- Les triggers ont créé les équipes, récupérer l'équipe générale
  SELECT id INTO v_general_team_id
  FROM workplace_teams
  WHERE company_id = v_company_id
    AND name = 'Général'
  LIMIT 1;

  IF v_general_team_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur: L''équipe Général n''a pas été créée automatiquement'
    );
  END IF;

  -- Récupérer le canal général
  SELECT id INTO v_general_channel_id
  FROM workplace_channels
  WHERE team_id = v_general_team_id
    AND name = 'général'
  LIMIT 1;

  IF v_general_channel_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur: Le canal général n''a pas été créé automatiquement'
    );
  END IF;

  -- Créer la subscription Free pour la nouvelle entreprise
  BEGIN
    INSERT INTO subscriptions (company_id, plan_id, status, billing_cycle, trial_ends_at)
    SELECT
      v_company_id,
      id,
      'active',
      'monthly',
      NOW() + INTERVAL '14 days'
    FROM subscription_plans
    WHERE code = 'free'
    LIMIT 1;
  EXCEPTION WHEN OTHERS THEN
    -- Ne pas bloquer la création de l'entreprise si la subscription échoue
    RAISE WARNING 'Erreur lors de la création de la subscription: %', SQLERRM;
  END;

  -- Assigner un rôle super_admin dans la table roles également
  BEGIN
    INSERT INTO roles (user_id, company_id, role_name)
    VALUES (p_user_id, v_company_id, 'super_admin');
  EXCEPTION WHEN OTHERS THEN
    -- Ne pas bloquer la création si le rôle existe déjà
    RAISE WARNING 'Erreur lors de l''attribution du rôle dans la table roles: %', SQLERRM;
  END;

  RETURN json_build_object(
    'success', true,
    'company_id', v_company_id,
    'country', v_country_name,
    'currency', v_currency
  );

EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Erreur inattendue: ' || SQLERRM
    );
END;
$$;

COMMENT ON FUNCTION create_company_for_user IS 'Crée une entreprise avec la devise correcte selon le pays et attribue automatiquement le rôle super_admin au créateur, pour TOUS les pays';
