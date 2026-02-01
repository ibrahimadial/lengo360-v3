/*
  # Calculer automatiquement le total des items de facture

  1. Modifications
    - Créer un trigger pour calculer automatiquement le champ `total` dans invoice_items
    - Mettre à jour les items existants avec le total calculé
    
  2. Calcul
    - total = (quantity × unit_price) × (1 - discount_rate/100) × (1 + tax_rate/100)
*/

-- Fonction pour calculer le total d'un item de facture
CREATE OR REPLACE FUNCTION calculate_invoice_item_total()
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
DROP TRIGGER IF EXISTS calculate_invoice_item_total_on_insert ON invoice_items;
CREATE TRIGGER calculate_invoice_item_total_on_insert
  BEFORE INSERT ON invoice_items
  FOR EACH ROW
  EXECUTE FUNCTION calculate_invoice_item_total();

-- Créer le trigger pour UPDATE
DROP TRIGGER IF EXISTS calculate_invoice_item_total_on_update ON invoice_items;
CREATE TRIGGER calculate_invoice_item_total_on_update
  BEFORE UPDATE ON invoice_items
  FOR EACH ROW
  EXECUTE FUNCTION calculate_invoice_item_total();

-- Mettre à jour les items existants avec le total calculé
UPDATE invoice_items
SET total = (
  (COALESCE(quantity, 0) * COALESCE(unit_price, 0)) * 
  (1 - COALESCE(discount_rate, 0) / 100) * 
  (1 + COALESCE(tax_rate, 0) / 100)
)
WHERE total IS NULL OR total = 0;