/*
  # Ajout de la colonne order_type à la table orders

  1. Modifications
    - Ajout de la colonne `order_type` avec les valeurs 'internal' ou 'supplier'
    - Valeur par défaut: 'internal' (commande client)
    - Mise à jour des commandes existantes
    
  2. Notes
    - Les commandes existantes seront marquées comme 'internal'
    - Cette colonne permet de distinguer les commandes clients des bons de commande fournisseurs
*/

-- Ajouter la colonne order_type si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'order_type'
  ) THEN
    ALTER TABLE orders 
    ADD COLUMN order_type text DEFAULT 'internal' CHECK (order_type IN ('internal', 'supplier'));
  END IF;
END $$;

-- Mettre à jour les commandes existantes pour qu'elles soient de type 'internal'
UPDATE orders SET order_type = 'internal' WHERE order_type IS NULL;
