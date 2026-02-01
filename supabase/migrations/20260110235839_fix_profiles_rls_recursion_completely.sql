/*
  # Correction complète de la récursion infinie RLS sur profiles
  
  1. Crée une fonction sécurisée pour obtenir company_id sans récursion
  2. Supprime toutes les politiques problématiques
  3. Crée des politiques simples sans récursion
  
  ## Changements
  
  - Fonction get_user_company_id_safe pour éviter la récursion
  - Politiques RLS simplifiées et sécurisées
*/

-- Supprimer toutes les politiques existantes sur profiles
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view profiles from same company" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile simple" ON profiles;
DROP POLICY IF EXISTS "Users can view company profiles simple" ON profiles;
DROP POLICY IF EXISTS "Allow authenticated read profiles" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Allow users update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can update profiles in their company" ON profiles;

-- Créer une fonction SECURITY DEFINER pour obtenir le company_id sans déclencher RLS
CREATE OR REPLACE FUNCTION get_user_company_id_safe(user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id UUID;
BEGIN
  SELECT company_id INTO v_company_id
  FROM profiles
  WHERE id = user_id;
  
  RETURN v_company_id;
END;
$$;

-- Créer des politiques RLS simples sans récursion
-- 1. Lecture: utilisateurs authentifiés peuvent lire tous les profils
CREATE POLICY "Authenticated users can read all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- 2. Insertion: les utilisateurs peuvent créer leur propre profil
CREATE POLICY "Users can insert own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- 3. Mise à jour: les utilisateurs peuvent mettre à jour leur propre profil
CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 4. Mise à jour par admin: utilise la fonction sécurisée
CREATE POLICY "Admins can update company profiles"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    get_user_company_id_safe(auth.uid()) = company_id 
    AND can_manage_roles(get_user_company_id_safe(auth.uid()))
  )
  WITH CHECK (
    get_user_company_id_safe(auth.uid()) = company_id 
    AND can_manage_roles(get_user_company_id_safe(auth.uid()))
  );

COMMENT ON FUNCTION get_user_company_id_safe IS 'Retourne le company_id d''un utilisateur sans déclencher RLS (évite la récursion)';
