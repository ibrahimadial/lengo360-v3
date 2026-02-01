/*
  # Créer les profils pour les admins du portail
  
  1. Nouveaux profils
    - Crée un profil pour chaque admin du portail dans la table profiles
    - Utilise company_id NULL pour les admins du portail
    
  2. Sécurité
    - Les admins du portail n'ont pas de company_id
    - Role défini comme 'super_admin'
*/

-- Insérer les profils pour les admins du portail
INSERT INTO profiles (id, email, first_name, last_name, company_id, role, is_active)
SELECT 
  pac.id,
  pac.email,
  COALESCE(pac.full_name, pac.username),
  '',
  NULL, -- Les admins du portail n'ont pas de company_id
  'super_admin',
  pac.is_active
FROM platform_admin_credentials pac
WHERE pac.is_active = true
ON CONFLICT (id) DO UPDATE
SET
  email = EXCLUDED.email,
  first_name = EXCLUDED.first_name,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active,
  updated_at = now();
