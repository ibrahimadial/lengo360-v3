/*
  # Ajouter la colonne discount_amount à la table invoices

  1. Modifications
    - Ajout de la colonne `discount_amount` à la table `invoices`
    - Cette colonne stocke le montant total de remise appliqué sur la facture
    - Valeur par défaut : 0
*/

-- Ajouter la colonne discount_amount si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' 
    AND column_name = 'discount_amount'
  ) THEN
    ALTER TABLE invoices 
    ADD COLUMN discount_amount numeric DEFAULT 0;
  END IF;
END $$;