/*
  # Correction de la foreign key manager_id dans departments

  1. Changements
    - Ajoute la foreign key manquante entre departments.manager_id et profiles.id
    - Permet de charger les départements avec leurs managers via Supabase

  2. Sécurité
    - Utilise ON DELETE SET NULL pour préserver les départements si un manager est supprimé
*/

-- Ajouter la foreign key manquante pour manager_id
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'departments_manager_id_fkey'
  ) THEN
    ALTER TABLE departments
    ADD CONSTRAINT departments_manager_id_fkey
    FOREIGN KEY (manager_id) 
    REFERENCES profiles(id)
    ON DELETE SET NULL;
  END IF;
END $$;

-- Créer un index pour améliorer les performances des jointures
CREATE INDEX IF NOT EXISTS idx_departments_manager_id ON departments(manager_id);
