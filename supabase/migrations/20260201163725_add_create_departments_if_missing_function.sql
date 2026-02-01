/*
  # Ajouter une fonction pour créer les départements si manquants

  1. Nouvelle fonction
    - Vérifie si l'entreprise a des départements
    - Crée les départements par défaut si aucun n'existe
    - Peut être appelée manuellement ou automatiquement

  2. Sécurité
    - Fonction SECURITY DEFINER pour bypasser RLS
    - Évite les doublons avec ON CONFLICT DO NOTHING
*/

-- Fonction pour créer les départements si l'entreprise n'en a pas
CREATE OR REPLACE FUNCTION ensure_company_has_departments(company_uuid uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dept_count integer;
BEGIN
  -- Vérifier combien de départements existent pour cette entreprise
  SELECT COUNT(*) INTO dept_count
  FROM departments
  WHERE company_id = company_uuid;

  -- Si aucun département n'existe, les créer
  IF dept_count = 0 THEN
    PERFORM create_default_departments_for_company(company_uuid);
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- Fonction RPC accessible depuis le client pour créer les départements manuellement
CREATE OR REPLACE FUNCTION rpc_create_departments_for_my_company()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_company_id uuid;
  dept_count_before integer;
  dept_count_after integer;
BEGIN
  -- Récupérer le company_id de l'utilisateur
  SELECT company_id INTO user_company_id
  FROM profiles
  WHERE id = auth.uid();

  IF user_company_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Aucune entreprise trouvée pour cet utilisateur'
    );
  END IF;

  -- Compter les départements avant
  SELECT COUNT(*) INTO dept_count_before
  FROM departments
  WHERE company_id = user_company_id;

  -- Créer les départements par défaut
  PERFORM create_default_departments_for_company(user_company_id);

  -- Compter les départements après
  SELECT COUNT(*) INTO dept_count_after
  FROM departments
  WHERE company_id = user_company_id;

  RETURN json_build_object(
    'success', true,
    'departments_before', dept_count_before,
    'departments_after', dept_count_after,
    'departments_created', dept_count_after - dept_count_before
  );
END;
$$;
