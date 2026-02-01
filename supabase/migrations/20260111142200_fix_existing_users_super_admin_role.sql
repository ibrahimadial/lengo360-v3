/*
  # Attribuer le rôle super_admin aux créateurs d'entreprises existants

  ## Problème

  Les utilisateurs qui ont créé leur entreprise avant la correction n'ont pas
  le rôle super_admin attribué dans leur profil, ce qui cause des problèmes
  de permissions (notamment avec le module RH et d'autres limitations).

  ## Solution

  1. Identifier les premiers utilisateurs de chaque entreprise (créateurs)
  2. Leur attribuer automatiquement le rôle 'super_admin' dans profiles.role
  3. S'assurer qu'un rôle "Super Administrateur" existe pour chaque entreprise
  4. Lier ce rôle au premier utilisateur via role_id

  ## Important

  Cette correction s'applique rétroactivement à tous les utilisateurs
  qui ont créé leur entreprise, quel que soit le pays.
*/

-- Étape 1 : Créer un rôle "Super Administrateur" pour chaque entreprise s'il n'existe pas
INSERT INTO roles (company_id, name, description, is_admin, is_default)
SELECT DISTINCT 
  c.id as company_id,
  'Super Administrateur' as name,
  'Administrateur principal avec tous les droits' as description,
  true as is_admin,
  false as is_default
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM roles r 
  WHERE r.company_id = c.id 
    AND r.name = 'Super Administrateur'
)
ON CONFLICT DO NOTHING;

-- Étape 2 : Mettre à jour le champ role dans profiles pour les premiers utilisateurs de chaque entreprise
UPDATE profiles
SET role = 'super_admin'
WHERE id IN (
  SELECT DISTINCT ON (company_id) id
  FROM profiles
  WHERE company_id IS NOT NULL
  ORDER BY company_id, created_at ASC
)
AND (role IS NULL OR role != 'super_admin');

-- Étape 3 : Lier le role_id au rôle "Super Administrateur" pour les utilisateurs super_admin
UPDATE profiles p
SET role_id = r.id
FROM roles r
WHERE p.role = 'super_admin'
  AND p.company_id = r.company_id
  AND r.name = 'Super Administrateur'
  AND (p.role_id IS NULL OR p.role_id != r.id);

-- Vérification : Compter combien d'utilisateurs ont été mis à jour
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM profiles
  WHERE role = 'super_admin';
  
  RAISE NOTICE 'Nombre d''utilisateurs avec le rôle super_admin : %', v_count;
END $$;

COMMENT ON COLUMN profiles.role IS 'Rôle direct de l''utilisateur (super_admin pour les créateurs d''entreprise). Prioritaire sur role_id.';
