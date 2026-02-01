/*
  # Ajout du champ ICE pour les clients marocains

  1. Modifications
    - Ajout de la colonne `ice` (Identifiant Commun de l'Entreprise) à la table `customers`
    - Ce champ est spécifique aux entreprises marocaines
    - Type: text, nullable

  2. Notes
    - L'ICE est un identifiant fiscal marocain obligatoire pour les entreprises
    - Ce champ sera affiché uniquement pour les clients de type "entreprise" situés au Maroc
*/

-- Ajouter le champ ICE à la table customers
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'ice'
  ) THEN
    ALTER TABLE customers ADD COLUMN ice text;
  END IF;
END $$;