/*
  # Ajout des colonnes manquantes à la table companies

  1. Colonnes ajoutées
    - `stamp_url` (text) - URL du cachet officiel de l'entreprise
    - `postal_code` (text) - Code postal
    - `tax_id` (text) - Numéro d'identification fiscale
    - `registration_number` (text) - Numéro d'immatriculation
    - `legal_info` (text) - Informations légales additionnelles
  
  2. Notes
    - Ces colonnes sont nécessaires pour le bon fonctionnement des paramètres généraux
    - Toutes les colonnes sont optionnelles (nullable)
*/

-- Ajouter les colonnes manquantes si elles n'existent pas déjà
DO $$ 
BEGIN
  -- Ajouter stamp_url
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'companies' AND column_name = 'stamp_url'
  ) THEN
    ALTER TABLE companies ADD COLUMN stamp_url text;
  END IF;

  -- Ajouter postal_code
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'companies' AND column_name = 'postal_code'
  ) THEN
    ALTER TABLE companies ADD COLUMN postal_code text;
  END IF;

  -- Ajouter tax_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'companies' AND column_name = 'tax_id'
  ) THEN
    ALTER TABLE companies ADD COLUMN tax_id text;
  END IF;

  -- Ajouter registration_number
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'companies' AND column_name = 'registration_number'
  ) THEN
    ALTER TABLE companies ADD COLUMN registration_number text;
  END IF;

  -- Ajouter legal_info
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'companies' AND column_name = 'legal_info'
  ) THEN
    ALTER TABLE companies ADD COLUMN legal_info text;
  END IF;
END $$;
