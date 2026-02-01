/*
  # Correction de la foreign key departments.manager_id

  1. Problème
    - La foreign key departments_manager_id_fkey pointait vers auth.users
    - Devrait pointer vers profiles pour permettre les JOINs avec Supabase

  2. Solution
    - Supprimer la foreign key existante vers auth.users
    - Créer une nouvelle foreign key vers profiles.id
    - Ajouter un index pour améliorer les performances

  3. Sécurité
    - ON DELETE SET NULL pour préserver les départements
*/

-- Supprimer la foreign key existante vers auth.users
ALTER TABLE departments
DROP CONSTRAINT IF EXISTS departments_manager_id_fkey;

-- Créer la nouvelle foreign key vers profiles
ALTER TABLE departments
ADD CONSTRAINT departments_manager_id_fkey
FOREIGN KEY (manager_id)
REFERENCES profiles(id)
ON DELETE SET NULL;

-- Créer un index pour améliorer les performances des jointures
CREATE INDEX IF NOT EXISTS idx_departments_manager_id ON departments(manager_id);

-- Mettre à jour les manager_id existants si nécessaire
-- (au cas où certains pointent vers des IDs qui n'existent pas dans profiles)
UPDATE departments
SET manager_id = NULL
WHERE manager_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = departments.manager_id
  );
