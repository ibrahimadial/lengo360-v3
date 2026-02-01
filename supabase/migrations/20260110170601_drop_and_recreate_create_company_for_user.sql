/*
  # Suppression et recréation de la fonction create_company_for_user

  Correction de la fonction avec les bons paramètres
  
  ## Changements
  
  - Supprime toutes les versions de la fonction
  - Recrée avec les paramètres attendus par le frontend
  - Retourne un objet JSON avec success et company_id
*/

-- Supprimer toutes les versions existantes de la fonction
DROP FUNCTION IF EXISTS create_company_for_user CASCADE;

-- Recréer la fonction avec la bonne signature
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
BEGIN
  -- Récupérer l'email de l'utilisateur
  SELECT email INTO v_email FROM profiles WHERE id = p_user_id;
  
  IF v_email IS NULL THEN
    SELECT email INTO v_email FROM auth.users WHERE id = p_user_id;
  END IF;

  -- Créer l'entreprise
  INSERT INTO companies (
    name,
    business_type,
    email,
    phone,
    country,
    currency,
    business_sector
  )
  VALUES (
    p_company_name,
    p_business_type,
    COALESCE(v_email, ''),
    p_phone,
    'Guinea',
    'GNF',
    p_business_sector
  )
  RETURNING id INTO v_company_id;

  -- Mettre à jour le profil utilisateur
  UPDATE profiles
  SET 
    company_id = v_company_id,
    first_name = p_first_name,
    last_name = p_last_name,
    phone = p_phone
  WHERE id = p_user_id;

  -- Créer l'équipe générale Workplace
  INSERT INTO workplace_teams (company_id, name, description)
  VALUES (
    v_company_id,
    'Général',
    'Équipe principale de l''entreprise'
  )
  RETURNING id INTO v_general_team_id;

  -- Ajouter l'utilisateur à l'équipe générale
  INSERT INTO workplace_team_members (team_id, user_id, role)
  VALUES (v_general_team_id, p_user_id, 'admin');

  -- Créer le canal général
  INSERT INTO workplace_channels (team_id, name, description, type)
  VALUES (
    v_general_team_id,
    'général',
    'Canal de discussion générale',
    'public'
  )
  RETURNING id INTO v_general_channel_id;

  -- Ajouter l'utilisateur au canal général
  INSERT INTO workplace_channel_members (channel_id, user_id)
  VALUES (v_general_channel_id, p_user_id);

  -- Retourner le résultat
  RETURN json_build_object(
    'success', true,
    'company_id', v_company_id
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

COMMENT ON FUNCTION create_company_for_user IS 'Crée une entreprise et configure le profil utilisateur lors de l''inscription';
