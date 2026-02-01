/*
  # Ajouter boîte postale aux clients

  1. Modifications
    - Ajoute le champ `po_box` (text) à la table `customers`
      - Pour stocker le numéro de boîte postale (BP) ou case postale (CP)
    
  2. Notes
    - Ce champ est optionnel
    - Sera affiché sur les devis et factures si renseigné
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'po_box'
  ) THEN
    ALTER TABLE customers ADD COLUMN po_box text;
  END IF;
END $$;
