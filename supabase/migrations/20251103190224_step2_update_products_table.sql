/*
  # Étape 2: Ajouter service_category_id à products

  1. Changements
    - Ajouter la colonne service_category_id
    - Migrer les références des services
    - Ajouter la contrainte FK
    - Créer l'index
*/

-- Ajouter la colonne
ALTER TABLE products ADD COLUMN service_category_id uuid;

-- Migrer les références pour les services
UPDATE products 
SET service_category_id = category_id
WHERE type = 'service' AND category_id IS NOT NULL;

-- Ajouter la contrainte FK
ALTER TABLE products 
  ADD CONSTRAINT products_service_category_id_fkey 
  FOREIGN KEY (service_category_id) REFERENCES service_categories(id) ON DELETE SET NULL;

-- Créer l'index
CREATE INDEX idx_products_service_category_id ON products(service_category_id);

-- Nettoyer category_id pour les services
UPDATE products 
SET category_id = NULL
WHERE type = 'service';