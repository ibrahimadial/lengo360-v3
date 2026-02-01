/*
  # Ajouter catégorie aux cabinets partenaires

  1. Changements
    - Ajouter colonne `category` à la table `partner_law_firms`
    - Les catégories sont : 'legal' (Juridique), 'accounting' (Comptable), 'communication' (Communication)
    - Valeur par défaut : 'legal' pour compatibilité avec les données existantes

  2. Notes
    - Les cabinets existants seront marqués comme 'legal' (juridique)
    - Permet de filtrer les cabinets par type de service
*/

-- Ajouter la colonne category
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'partner_law_firms' AND column_name = 'category'
  ) THEN
    ALTER TABLE partner_law_firms
    ADD COLUMN category text DEFAULT 'legal' CHECK (category IN ('legal', 'accounting', 'communication'));
  END IF;
END $$;

-- Créer un index pour optimiser les recherches par catégorie
CREATE INDEX IF NOT EXISTS idx_partner_law_firms_category ON partner_law_firms(category);

-- Mettre à jour les cabinets existants avec la catégorie par défaut
UPDATE partner_law_firms
SET category = 'legal'
WHERE category IS NULL;
