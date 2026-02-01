/*
  # Calculer automatiquement le total des items de commande

  1. Modifications
    - Ajouter le champ `total` à order_items s'il n'existe pas
    - Créer un trigger pour calculer automatiquement le champ `total` dans order_items
    - Mettre à jour les items existants avec le total calculé
    
  2. Calcul
    - total = (quantity × unit_price) × (1 - discount_rate/100) × (1 + tax_rate/100)
*/

-- Ajouter la colonne total si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'total'
  ) THEN
    ALTER TABLE order_items ADD COLUMN total numeric(15,2);
  END IF;
END $$;

-- Fonction pour calculer le total d'un item de commande
CREATE OR REPLACE FUNCTION calculate_order_item_total()
RETURNS TRIGGER AS $$
BEGIN
  -- Calculer le total: (quantité × prix unitaire) - remise + TVA
  NEW.total := (
    (COALESCE(NEW.quantity, 0) * COALESCE(NEW.unit_price, 0)) * 
    (1 - COALESCE(NEW.discount_rate, 0) / 100) * 
    (1 + COALESCE(NEW.tax_rate, 0) / 100)
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour INSERT
DROP TRIGGER IF EXISTS calculate_order_item_total_on_insert ON order_items;
CREATE TRIGGER calculate_order_item_total_on_insert
  BEFORE INSERT ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION calculate_order_item_total();

-- Créer le trigger pour UPDATE
DROP TRIGGER IF EXISTS calculate_order_item_total_on_update ON order_items;
CREATE TRIGGER calculate_order_item_total_on_update
  BEFORE UPDATE ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION calculate_order_item_total();

-- Mettre à jour les items existants avec le total calculé
UPDATE order_items
SET total = (
  (COALESCE(quantity, 0) * COALESCE(unit_price, 0)) * 
  (1 - COALESCE(discount_rate, 0) / 100) * 
  (1 + COALESCE(tax_rate, 0) / 100)
)
WHERE total IS NULL OR total = 0;