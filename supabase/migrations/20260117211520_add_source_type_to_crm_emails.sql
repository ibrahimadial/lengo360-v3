/*
  # Ajouter un champ source aux emails CRM

  1. Modifications
    - Ajouter la colonne `source` à crm_emails pour distinguer les types d'emails
    - Valeurs possibles: 'crm', 'campaign', 'manual', 'integration'
    - Par défaut: 'crm' pour les emails existants

  2. Notes
    - Les emails de type 'campaign' seront exclus de l'affichage dans la section CRM
    - Les emails CRM normaux utiliseront 'crm' ou 'manual'
*/

-- Ajouter la colonne source si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'crm_emails' AND column_name = 'source'
  ) THEN
    ALTER TABLE crm_emails 
    ADD COLUMN source text DEFAULT 'crm' CHECK (source IN ('crm', 'campaign', 'manual', 'integration'));
  END IF;
END $$;

-- Mettre à jour tous les emails existants pour qu'ils aient 'crm' comme source
UPDATE crm_emails 
SET source = 'crm' 
WHERE source IS NULL;