/*
  # Ajouter une colonne région générique pour tous les pays

  1. Modifications
    - Ajoute une colonne `region` générique à la table company_segmentation_data
    - Migre les données de `region_guinea` vers `region`
    - Met à jour les entreprises du Maroc avec leur région
  
  2. Données
    - Les régions de Guinée sont migrées depuis region_guinea
    - Les entreprises du Maroc reçoivent leur région appropriée
*/

-- Ajouter la colonne region si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'company_segmentation_data' AND column_name = 'region'
  ) THEN
    ALTER TABLE company_segmentation_data ADD COLUMN region TEXT;
  END IF;
END $$;

-- Migrer les données existantes de region_guinea vers region
UPDATE company_segmentation_data 
SET region = region_guinea 
WHERE region_guinea IS NOT NULL AND (region IS NULL OR region = '');

-- Mettre à jour les entreprises du Maroc avec Casablanca-Settat par défaut
UPDATE company_segmentation_data csd
SET region = 'Casablanca-Settat'
FROM companies c
WHERE csd.company_id = c.id
AND LOWER(c.country) IN ('maroc', 'morocco', 'marruecos')
AND (csd.region IS NULL OR csd.region = '');

-- Mettre à jour le trigger pour utiliser la colonne region
CREATE OR REPLACE FUNCTION create_company_segmentation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO company_segmentation_data (company_id, region, country, company_size)
  VALUES (
    NEW.id,
    CASE 
      WHEN LOWER(NEW.country) IN ('guinea', 'guinée', 'guinee') THEN 'Conakry'
      WHEN LOWER(NEW.country) IN ('maroc', 'morocco', 'marruecos') THEN 'Casablanca-Settat'
      ELSE NULL
    END,
    COALESCE(NEW.country, 'Guinea'),
    'micro'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
