/*
  # Ajout des conditions de vente aux paramètres d'entreprise

  1. Modifications
    - Ajout de la colonne `sales_conditions` à la table `company_settings`
    - Type: text (pour permettre du contenu long)
    - Nullable pour la rétrocompatibilité

  2. Notes
    - Les conditions de vente seront affichées sur les devis et factures
    - Le champ est optionnel pour ne pas casser les configurations existantes
*/

-- Ajouter la colonne sales_conditions à la table company_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_settings' AND column_name = 'sales_conditions'
  ) THEN
    ALTER TABLE company_settings ADD COLUMN sales_conditions text;
  END IF;
END $$;