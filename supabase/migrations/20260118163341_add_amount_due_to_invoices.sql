/*
  # Ajouter la colonne amount_due à la table invoices

  1. Modifications
    - Ajout de la colonne `amount_due` à la table `invoices`
    - Cette colonne stocke le montant restant à payer sur la facture
*/

-- Ajouter la colonne amount_due si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' 
    AND column_name = 'amount_due'
  ) THEN
    ALTER TABLE invoices 
    ADD COLUMN amount_due decimal(15, 2) DEFAULT 0;
  END IF;
END $$;

-- Mettre à jour les factures existantes pour calculer amount_due
UPDATE invoices
SET amount_due = total_amount - COALESCE(amount_paid, 0)
WHERE amount_due IS NULL OR amount_due = 0;