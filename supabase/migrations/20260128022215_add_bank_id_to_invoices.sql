/*
  # Ajouter le compte bancaire aux factures

  1. Modifications
    - Ajout de la colonne `bank_id` à la table `invoices`
      - Référence vers la table `banks`
      - Permet de sélectionner le compte bancaire lors de la création de la facture
      - Les informations bancaires du PDF proviendront de ce compte
    
  2. Notes
    - La colonne est nullable pour les factures existantes
    - Un index est créé pour améliorer les performances
*/

-- Ajouter la colonne bank_id à la table invoices
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS bank_id uuid REFERENCES banks(id) ON DELETE SET NULL;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_invoices_bank_id ON invoices(bank_id);

-- Commentaire pour documenter la colonne
COMMENT ON COLUMN invoices.bank_id IS 'Compte bancaire sélectionné pour cette facture - les coordonnées bancaires du PDF seront celles de ce compte';
