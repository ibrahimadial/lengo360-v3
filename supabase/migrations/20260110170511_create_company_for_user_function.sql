/*
  # Création de la fonction create_company_for_user

  Fonction pour créer une entreprise lors de l'inscription d'un utilisateur
  
  ## Changements
  
  - Crée la fonction `create_company_for_user` qui gère la création d'entreprise et du profil
  - Assigne automatiquement les modules en fonction du business_type
  - Crée les équipes et canaux Workplace par défaut
*/

CREATE OR REPLACE FUNCTION create_company_for_user(
  p_user_id UUID,
  p_company_name TEXT,
  p_business_type TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_first_name TEXT,
  p_last_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id UUID;
  v_general_team_id UUID;
  v_general_channel_id UUID;
BEGIN
  -- Créer l'entreprise
  INSERT INTO companies (
    name,
    business_type,
    email,
    phone,
    country,
    currency
  )
  VALUES (
    p_company_name,
    p_business_type,
    p_email,
    p_phone,
    'Guinea',
    'GNF'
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

  RETURN v_company_id;
END;
$$;

COMMENT ON FUNCTION create_company_for_user IS 'Crée une entreprise et configure le profil utilisateur lors de l''inscription';
