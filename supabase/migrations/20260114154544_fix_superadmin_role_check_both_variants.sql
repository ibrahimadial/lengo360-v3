/*
  # Correction de la vérification du rôle Super Admin

  1. Modifications
    - Accepter à la fois "Super Admin" et "Super Administrateur"
    - Mise à jour de la fonction is_user_superadmin()

  2. Notes
    - Permet de gérer les deux versions du nom du rôle
*/

-- Correction de la fonction pour vérifier si un utilisateur est superadmin
CREATE OR REPLACE FUNCTION is_user_superadmin(user_id_param uuid)
RETURNS boolean AS $$
DECLARE
  v_role_name text;
BEGIN
  SELECT r.name INTO v_role_name
  FROM profiles p
  INNER JOIN roles r ON p.role_id = r.id
  WHERE p.id = user_id_param
  LIMIT 1;
  
  RETURN v_role_name IN ('Super Admin', 'Super Administrateur');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;