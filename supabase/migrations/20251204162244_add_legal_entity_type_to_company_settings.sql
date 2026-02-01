/*
  # Ajout du champ Type d'entité légale

  1. Modifications
    - Ajoute la colonne `legal_entity_type` à la table `company_settings`
    - Ajoute la colonne `legal_entity_type` à la table `companies`
    - Type: text avec valeur par défaut NULL
    - Valeurs possibles: 'SARLU', 'SA', 'SARL', 'SNC', 'SCS', 'GIE', 'EI', 'SUARL', 'Autre'

  2. Notes
    - Ce champ remplace l'ancien concept de "forme juridique"
    - Il permet de définir le type d'entité légale de l'entreprise
*/

-- Ajouter la colonne legal_entity_type à company_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_settings' AND column_name = 'legal_entity_type'
  ) THEN
    ALTER TABLE company_settings ADD COLUMN legal_entity_type text DEFAULT NULL;
  END IF;
END $$;

-- Ajouter la colonne legal_entity_type à companies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'legal_entity_type'
  ) THEN
    ALTER TABLE companies ADD COLUMN legal_entity_type text DEFAULT NULL;
  END IF;
END $$;
