/*
  # Ajouter la colonne active aux départements du workspace
  
  1. Modification
    - Ajouter les colonnes `active` et `updated_at` à workplace_departments
    - Synchroniser avec les départements de la table departments
    
  2. Objectif
    - Permettre de désactiver des départements dans le workspace
    - Afficher uniquement les départements actifs dans le workspace
*/

-- Ajouter la colonne active si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workplace_departments' 
    AND column_name = 'active'
  ) THEN
    ALTER TABLE workplace_departments 
    ADD COLUMN active boolean DEFAULT true;
  END IF;
END $$;

-- Ajouter la colonne updated_at si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workplace_departments' 
    AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE workplace_departments 
    ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

-- Ajouter une contrainte unique sur company_id + name si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'workplace_departments_company_id_name_key'
  ) THEN
    ALTER TABLE workplace_departments 
    ADD CONSTRAINT workplace_departments_company_id_name_key 
    UNIQUE (company_id, name);
  END IF;
EXCEPTION
  WHEN duplicate_table THEN NULL;
  WHEN others THEN NULL;
END $$;

-- Synchroniser les départements de departments vers workplace_departments
DO $$
DECLARE
  company_rec RECORD;
  dept_rec RECORD;
  existing_wp_dept uuid;
BEGIN
  FOR company_rec IN SELECT id FROM companies LOOP
    
    -- Pour chaque département de la table departments
    FOR dept_rec IN 
      SELECT id, name, description, active
      FROM departments
      WHERE company_id = company_rec.id
    LOOP
      
      -- Vérifier si le département existe déjà dans workplace_departments
      SELECT id INTO existing_wp_dept
      FROM workplace_departments
      WHERE company_id = company_rec.id
      AND name = dept_rec.name
      LIMIT 1;
      
      IF existing_wp_dept IS NOT NULL THEN
        -- Mettre à jour le département existant
        UPDATE workplace_departments
        SET 
          description = dept_rec.description,
          active = dept_rec.active,
          updated_at = now()
        WHERE id = existing_wp_dept;
      ELSE
        -- Créer le département s'il n'existe pas
        INSERT INTO workplace_departments (company_id, name, description, active)
        VALUES (company_rec.id, dept_rec.name, dept_rec.description, dept_rec.active)
        ON CONFLICT (company_id, name) DO UPDATE
        SET 
          description = EXCLUDED.description,
          active = EXCLUDED.active,
          updated_at = now();
      END IF;
      
    END LOOP;
    
  END LOOP;
END $$;

-- Créer un trigger pour synchroniser automatiquement
CREATE OR REPLACE FUNCTION sync_departments_to_workplace()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Lors de la création d'un département
  IF TG_OP = 'INSERT' THEN
    INSERT INTO workplace_departments (company_id, name, description, active)
    VALUES (NEW.company_id, NEW.name, NEW.description, NEW.active)
    ON CONFLICT (company_id, name) DO UPDATE
    SET 
      description = EXCLUDED.description,
      active = EXCLUDED.active,
      updated_at = now();
    
    RETURN NEW;
  END IF;
  
  -- Lors de la mise à jour d'un département
  IF TG_OP = 'UPDATE' THEN
    UPDATE workplace_departments
    SET 
      name = NEW.name,
      description = NEW.description,
      active = NEW.active,
      updated_at = now()
    WHERE company_id = NEW.company_id
    AND name = OLD.name;
    
    RETURN NEW;
  END IF;
  
  -- Lors de la suppression d'un département (désactiver au lieu de supprimer)
  IF TG_OP = 'DELETE' THEN
    UPDATE workplace_departments
    SET active = false, updated_at = now()
    WHERE company_id = OLD.company_id
    AND name = OLD.name;
    
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$$;

-- Créer le trigger sur la table departments
DROP TRIGGER IF EXISTS sync_to_workplace_departments ON departments;

CREATE TRIGGER sync_to_workplace_departments
  AFTER INSERT OR UPDATE OR DELETE ON departments
  FOR EACH ROW
  EXECUTE FUNCTION sync_departments_to_workplace();
