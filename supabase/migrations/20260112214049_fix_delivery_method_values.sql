/*
  # Correction des valeurs de delivery_method

  1. Mise à jour
    - Modifier la contrainte de delivery_method pour accepter les bonnes valeurs
    - Mettre à jour les valeurs existantes
*/

-- Supprimer l'ancienne contrainte si elle existe
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage
    WHERE table_name = 'orders' AND constraint_name LIKE '%delivery_method%'
  ) THEN
    ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_delivery_method_check;
    ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_delivery_method_check1;
    ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_delivery_method_check2;
  END IF;
END $$;

-- Mettre à jour les valeurs existantes
UPDATE orders 
SET delivery_method = CASE 
  WHEN delivery_method IN ('livraison_domicile', 'livraison_express') THEN 'physical'
  WHEN delivery_method = 'en_ligne' THEN 'digital'
  ELSE 'physical'
END
WHERE delivery_method NOT IN ('physical', 'digital', 'mixed');

-- Modifier la colonne avec la nouvelle contrainte
ALTER TABLE orders 
  ALTER COLUMN delivery_method SET DEFAULT 'physical',
  ADD CONSTRAINT orders_delivery_method_check 
    CHECK (delivery_method IN ('physical', 'digital', 'mixed'));
