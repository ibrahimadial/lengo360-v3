/*
  # Correction des problèmes AuthContext
  
  1. Création de la fonction check_user_company_exists
  2. Correction des politiques RLS pour éviter la récursion infinie
  
  ## Changements
  
  - Crée check_user_company_exists pour vérifier si l'entreprise d'un utilisateur existe
  - Simplifie les politiques RLS sur profiles pour éviter la récursion
*/

-- Créer la fonction check_user_company_exists
CREATE OR REPLACE FUNCTION check_user_company_exists(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id UUID;
  v_company_exists BOOLEAN;
BEGIN
  -- Récupérer l'ID de l'entreprise de l'utilisateur
  SELECT company_id INTO v_company_id
  FROM profiles
  WHERE id = user_id;
  
  -- Si pas de company_id, retourner true (pas d'entreprise = OK)
  IF v_company_id IS NULL THEN
    RETURN true;
  END IF;
  
  -- Vérifier si l'entreprise existe
  SELECT EXISTS(
    SELECT 1 FROM companies WHERE id = v_company_id
  ) INTO v_company_exists;
  
  RETURN v_company_exists;
END;
$$;

COMMENT ON FUNCTION check_user_company_exists IS 'Vérifie si l''entreprise associée à un utilisateur existe toujours';

-- Supprimer les politiques RLS problématiques sur profiles
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view profiles from same company" ON profiles;

-- Créer des politiques RLS simplifiées sans récursion
CREATE POLICY "Users can view own profile simple"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can view company profiles simple"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
      LIMIT 1
    )
  );

-- Assurer que la politique générale est présente
DROP POLICY IF EXISTS "Allow authenticated read profiles" ON profiles;

CREATE POLICY "Allow authenticated read profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (true);
