/*
  # Ajouter une contrainte de foreign key entre company_modules et available_modules

  1. Changements
    - Ajouter une foreign key sur `company_modules.module_code` référençant `available_modules.module_code`
    - Cela permet de s'assurer que seuls les modules définis dans available_modules peuvent être activés
    - Cela permet aussi de faire des jointures pour filtrer par `is_active`

  2. Sécurité
    - Aucun changement RLS nécessaire
*/

-- Ajouter la contrainte de foreign key si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'company_modules_module_code_fkey'
      AND table_name = 'company_modules'
  ) THEN
    ALTER TABLE company_modules
      ADD CONSTRAINT company_modules_module_code_fkey
      FOREIGN KEY (module_code)
      REFERENCES available_modules(module_code)
      ON DELETE CASCADE;
  END IF;
END $$;
