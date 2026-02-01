/*
  # Ajouter un champ pour le bon de commande client

  1. Nouvelle Colonne
    - `purchase_order_file` : URL du fichier bon de commande uploadé par le client
    - `purchase_order_filename` : Nom original du fichier

  2. Utilisation
    - Permet d'attacher le bon de commande du client à la commande
    - Stocké dans le bucket company-assets
*/

-- Ajouter les colonnes pour le bon de commande client
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS purchase_order_file text,
ADD COLUMN IF NOT EXISTS purchase_order_filename text;

COMMENT ON COLUMN orders.purchase_order_file IS 'URL du fichier bon de commande client uploadé';
COMMENT ON COLUMN orders.purchase_order_filename IS 'Nom original du fichier bon de commande';
