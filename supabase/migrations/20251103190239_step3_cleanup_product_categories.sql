/*
  # Étape 3: Nettoyer product_categories

  1. Changements
    - Supprimer la colonne type de product_categories
    - Cette table ne contient maintenant que des catégories de produits
*/

-- Supprimer la colonne type
ALTER TABLE product_categories DROP COLUMN IF EXISTS type;