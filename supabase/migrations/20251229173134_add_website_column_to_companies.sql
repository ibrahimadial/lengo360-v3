/*
  # Ajout de la colonne website à la table companies

  1. Colonne ajoutée
    - `website` (text) - Site web de l'entreprise
  
  2. Notes
    - Colonne optionnelle (nullable)
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'companies' AND column_name = 'website'
  ) THEN
    ALTER TABLE companies ADD COLUMN website text;
  END IF;
END $$;
