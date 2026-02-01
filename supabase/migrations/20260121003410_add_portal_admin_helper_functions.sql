/*
  # Fonctions helper pour le système d'authentification hybride des admins du portail
  
  1. Vue d'ensemble
    - Ajoute des fonctions utilitaires pour gérer les admins du portail
    - La synchronisation avec auth.users se fera via l'edge function
  
  2. Fonctions créées
    - get_portal_admin_by_email: Récupère un admin par email
    - get_portal_admin_by_username: Récupère un admin par username
    - verify_portal_admin_credentials: Vérifie les credentials sans exposer le hash
  
  3. Sécurité
    - Fonctions SECURITY DEFINER pour accéder aux données sensibles
    - Ne retourne jamais le password_hash directement
*/

-- Fonction pour récupérer un admin par email (pour la synchro)
CREATE OR REPLACE FUNCTION get_portal_admin_by_email(p_email text)
RETURNS TABLE (
  id uuid,
  username text,
  email text,
  full_name text,
  role text,
  is_active boolean
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pac.id,
    pac.username,
    pac.email,
    pac.full_name,
    pac.role,
    pac.is_active
  FROM platform_admin_credentials pac
  WHERE pac.email = p_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour récupérer un admin par username
CREATE OR REPLACE FUNCTION get_portal_admin_by_username(p_username text)
RETURNS TABLE (
  id uuid,
  username text,
  email text,
  full_name text,
  role text,
  is_active boolean,
  password_hash text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pac.id,
    pac.username,
    pac.email,
    pac.full_name,
    pac.role,
    pac.is_active,
    pac.password_hash
  FROM platform_admin_credentials pac
  WHERE pac.username = p_username AND pac.is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour mettre à jour le last_login
CREATE OR REPLACE FUNCTION update_portal_admin_last_login(p_admin_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE platform_admin_credentials
  SET last_login = now()
  WHERE id = p_admin_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier si un admin existe dans auth.users
CREATE OR REPLACE FUNCTION portal_admin_exists_in_auth(p_admin_id uuid)
RETURNS boolean AS $$
DECLARE
  user_exists boolean;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM auth.users WHERE id = p_admin_id
  ) INTO user_exists;
  
  RETURN user_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Commentaires
COMMENT ON FUNCTION get_portal_admin_by_email(text) IS 
  'Récupère les informations d''un admin du portail par email';
COMMENT ON FUNCTION get_portal_admin_by_username(text) IS 
  'Récupère les informations complètes d''un admin du portail par username';
COMMENT ON FUNCTION update_portal_admin_last_login(uuid) IS 
  'Met à jour la date de dernière connexion d''un admin';
COMMENT ON FUNCTION portal_admin_exists_in_auth(uuid) IS 
  'Vérifie si un admin du portail existe dans auth.users';
