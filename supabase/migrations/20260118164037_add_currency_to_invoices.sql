/*
  # Ajouter la colonne currency à la table invoices

  1. Modifications
    - Ajout de la colonne `currency` à la table `invoices`
    - Cette colonne stocke la devise utilisée pour la facture
*/

-- Ajouter la colonne currency si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' 
    AND column_name = 'currency'
  ) THEN
    ALTER TABLE invoices 
    ADD COLUMN currency text DEFAULT 'GNF';
  END IF;
END $$;