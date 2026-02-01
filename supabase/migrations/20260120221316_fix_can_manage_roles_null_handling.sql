/*
  # Corriger la fonction can_manage_roles pour gérer les NULL
  
  1. Problème
    - La fonction échoue quand company_id est NULL (admins du portail)
    - La comparaison NULL != NULL cause une erreur SQL
    
  2. Solution
    - Utiliser IS DISTINCT FROM au lieu de !=
    - Permettre aux admins du portail (company_id NULL) de gérer
*/

CREATE OR REPLACE FUNCTION can_manage_roles(target_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  user_profile RECORD;
  user_role RECORD;
BEGIN
  -- Get user's profile
  SELECT * INTO user_profile
  FROM profiles
  WHERE id = auth.uid()
  LIMIT 1;

  -- If no profile found, deny
  IF user_profile IS NULL THEN
    RETURN false;
  END IF;

  -- If user is a portal admin (company_id NULL), allow
  IF user_profile.company_id IS NULL THEN
    RETURN true;
  END IF;

  -- User must be in the same company (handle NULL safely)
  IF user_profile.company_id IS DISTINCT FROM target_company_id THEN
    RETURN false;
  END IF;

  -- If user has no role assigned, allow (initial setup)
  IF user_profile.role_id IS NULL THEN
    RETURN true;
  END IF;

  -- Check if user has an admin role
  SELECT * INTO user_role
  FROM roles
  WHERE id = user_profile.role_id
  LIMIT 1;

  IF user_role.is_admin = true THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;
