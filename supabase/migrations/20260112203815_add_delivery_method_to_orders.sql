/*
  # Ajouter méthode de livraison aux commandes

  1. Modifications
    - Ajout de la colonne `delivery_method` à la table `orders`
      - Type: text avec contrainte CHECK pour les valeurs autorisées
      - Valeurs: 'en_ligne', 'retrait_magasin', 'livraison_domicile', 'livraison_express', 'coursier'
      - Valeur par défaut: 'livraison_domicile'
  
  2. Notes
    - Cette colonne permet de spécifier comment la commande sera livrée au client
*/

-- Ajouter la colonne delivery_method à la table orders si elle n'existe pas déjà
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'delivery_method'
  ) THEN
    ALTER TABLE orders 
    ADD COLUMN delivery_method text DEFAULT 'livraison_domicile' 
    CHECK (delivery_method IN ('en_ligne', 'retrait_magasin', 'livraison_domicile', 'livraison_express', 'coursier'));
  END IF;
END $$;