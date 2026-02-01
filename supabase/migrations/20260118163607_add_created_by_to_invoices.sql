/*
  # Ajouter la colonne created_by à la table invoices

  1. Modifications
    - Ajout de la colonne `created_by` à la table `invoices`
    - Cette colonne stocke l'ID de l'utilisateur qui a créé la facture
*/

-- Ajouter la colonne created_by si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' 
    AND column_name = 'created_by'
  ) THEN
    ALTER TABLE invoices 
    ADD COLUMN created_by uuid REFERENCES profiles(id);
  END IF;
END $$;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_invoices_created_by ON invoices(created_by);