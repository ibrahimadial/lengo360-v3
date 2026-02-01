/*
  # Correction du trigger de déduction de stock

  1. Correction
    - Supprimer la référence à la colonne item_type qui n'existe pas dans order_items
    - Tous les items avec un product_id sont considérés comme des produits
    
  2. Résultat
    - Le passage en statut "processing" fonctionnera correctement
*/

CREATE OR REPLACE FUNCTION deduct_stock_when_order_processing()
RETURNS TRIGGER AS $$
DECLARE
  v_item RECORD;
  v_product RECORD;
  v_warehouse_id uuid;
BEGIN
  IF NEW.status = 'processing' AND OLD.status != 'processing' THEN
    
    SELECT id INTO v_warehouse_id
    FROM warehouses
    WHERE company_id = NEW.company_id
    ORDER BY created_at
    LIMIT 1;

    -- Parcourir tous les items qui ont un product_id (ce sont les produits)
    FOR v_item IN
      SELECT oi.*, p.id as product_id, p.name as product_name
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = NEW.id
      AND oi.product_id IS NOT NULL
    LOOP
      INSERT INTO stock_movements (
        company_id,
        product_id,
        warehouse_id,
        movement_type,
        quantity,
        reference_type,
        reference_id,
        notes,
        created_at
      )
      VALUES (
        NEW.company_id,
        v_item.product_id,
        v_warehouse_id,
        'out',
        v_item.quantity,
        'order',
        NEW.id,
        'Déduction automatique pour commande ' || NEW.order_number,
        NOW()
      );

      UPDATE stock_levels
      SET 
        quantity = quantity - v_item.quantity,
        updated_at = NOW()
      WHERE company_id = NEW.company_id
      AND product_id = v_item.product_id
      AND warehouse_id = v_warehouse_id;

      IF NOT FOUND THEN
        INSERT INTO stock_levels (
          company_id,
          product_id,
          warehouse_id,
          quantity,
          created_at,
          updated_at
        )
        VALUES (
          NEW.company_id,
          v_item.product_id,
          v_warehouse_id,
          -v_item.quantity,
          NOW(),
          NOW()
        );
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
