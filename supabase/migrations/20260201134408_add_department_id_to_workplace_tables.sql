/*
  # Ajout de la colonne department_id aux tables workplace
  
  1. Modifications
    - Ajoute department_id à workplace_channels pour lier les canaux aux départements
    - Ajoute department_id à workplace_documents pour lier les documents aux départements
    - Ajoute department_id à workplace_posts pour lier les posts aux départements
    - Ajoute les contraintes de clé étrangère appropriées
    - Crée des index pour améliorer les performances des requêtes
  
  2. Sécurité
    - Maintien des politiques RLS existantes
    - Les colonnes sont nullable pour permettre les données existantes
*/

-- Ajouter department_id à workplace_channels
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workplace_channels' AND column_name = 'department_id'
  ) THEN
    ALTER TABLE workplace_channels 
    ADD COLUMN department_id uuid REFERENCES workplace_departments(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_workplace_channels_department_id 
    ON workplace_channels(department_id);
  END IF;
END $$;

-- Ajouter department_id à workplace_documents
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workplace_documents' AND column_name = 'department_id'
  ) THEN
    ALTER TABLE workplace_documents 
    ADD COLUMN department_id uuid REFERENCES workplace_departments(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_workplace_documents_department_id 
    ON workplace_documents(department_id);
  END IF;
END $$;

-- Ajouter department_id à workplace_posts si elle n'existe pas déjà
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workplace_posts' AND column_name = 'department_id'
  ) THEN
    ALTER TABLE workplace_posts 
    ADD COLUMN department_id uuid REFERENCES workplace_departments(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_workplace_posts_department_id 
    ON workplace_posts(department_id);
  END IF;
END $$;