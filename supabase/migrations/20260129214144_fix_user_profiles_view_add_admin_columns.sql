/*
  # Ajout des colonnes is_admin et is_superadmin à la vue user_profiles_with_email

  1. Supprime et recrée la vue pour inclure les colonnes is_admin et is_superadmin
  2. Permet au composant UserManager de charger et sauvegarder ces valeurs correctement

  ## Changements

  - Supprime l'ancienne vue
  - Recrée la vue avec `is_admin` et `is_superadmin`
*/

-- Supprimer l'ancienne vue
DROP VIEW IF EXISTS user_profiles_with_email;

-- Recréer la vue avec les colonnes is_admin et is_superadmin
CREATE VIEW user_profiles_with_email AS
SELECT 
  p.id,
  p.company_id,
  p.first_name,
  p.last_name,
  COALESCE(p.first_name || ' ' || p.last_name, 'Utilisateur') as full_name,
  COALESCE(au.email, p.email) as email,
  p.phone,
  p.department_id,
  p.role_id,
  p.is_active,
  p.is_admin,
  p.is_superadmin,
  p.last_login,
  p.created_at,
  p.updated_at,
  -- Role data as JSON
  jsonb_build_object(
    'name', r.name,
    'is_admin', r.is_admin
  ) as role_data,
  -- Department data as JSON
  jsonb_build_object(
    'name', d.name
  ) as department_data
FROM profiles p
LEFT JOIN auth.users au ON au.id = p.id
LEFT JOIN roles r ON r.id = p.role_id
LEFT JOIN departments d ON d.id = p.department_id;

-- Grant access to authenticated users
GRANT SELECT ON user_profiles_with_email TO authenticated;