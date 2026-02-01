/*
  # Ajouter la colonne description à la table invoices

  1. Modifications
    - Ajout de la colonne `description` à la table `invoices`
    - Cette colonne stocke une description optionnelle pour la facture
*/

-- Ajouter la colonne description si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' 
    AND column_name = 'description'
  ) THEN
    ALTER TABLE invoices 
    ADD COLUMN description text;
  END IF;
END $$;