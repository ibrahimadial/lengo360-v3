/*
  # Ajouter le support du pays par défaut

  1. Modifications
    - Ajouter une colonne `is_default` à la table `active_countries`
    - Définir la Guinée comme pays par défaut

  2. Notes
    - Un seul pays peut être défini comme pays par défaut
    - Le pays par défaut sera présélectionné lors de l'inscription
*/

-- Ajouter la colonne is_default si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'active_countries' AND column_name = 'is_default'
  ) THEN
    ALTER TABLE active_countries ADD COLUMN is_default boolean DEFAULT false;
  END IF;
END $$;

-- Définir la Guinée comme pays par défaut
UPDATE active_countries SET is_default = false WHERE is_default = true;
UPDATE active_countries SET is_default = true WHERE code = 'GN';
