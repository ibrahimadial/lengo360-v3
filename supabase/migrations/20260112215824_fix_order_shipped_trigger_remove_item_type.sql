/*
  # Correction du trigger de création de livraison

  1. Correction
    - Supprimer la référence à la colonne item_type qui n'existe pas dans order_items
    - Simplifier la logique: tous les items avec product_id sont des produits
    
  2. Résultat
    - Le passage en statut "shipped" fonctionnera correctement
*/

CREATE OR REPLACE FUNCTION create_delivery_when_order_shipped()
RETURNS TRIGGER AS $$
DECLARE
  v_shipment_id uuid;
  v_shipment_number text;
  v_has_products boolean := false;
BEGIN
  IF NEW.status = 'shipped' AND OLD.status != 'shipped' THEN
    
    -- Vérifier s'il y a des produits dans la commande
    SELECT EXISTS(
      SELECT 1 FROM order_items 
      WHERE order_id = NEW.id 
      AND product_id IS NOT NULL
    ) INTO v_has_products;

    -- Créer un shipment si la commande contient des produits
    IF v_has_products THEN
      -- Générer le numéro de livraison
      SELECT 'SHIP-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
        SELECT COUNT(*) + 1
        FROM shipments
        WHERE company_id = NEW.company_id
        AND DATE(created_at) = CURRENT_DATE
      )::text, 4, '0')
      INTO v_shipment_number;

      -- Créer le shipment
      INSERT INTO shipments (
        company_id,
        shipment_number,
        order_id,
        customer_id,
        shipment_date,
        expected_delivery_date,
        status,
        tracking_number,
        shipping_address,
        city,
        country,
        contact_phone,
        shipping_cost,
        notes,
        created_at,
        updated_at
      )
      VALUES (
        NEW.company_id,
        v_shipment_number,
        NEW.id,
        NEW.customer_id,
        CURRENT_DATE,
        NEW.expected_delivery_date,
        'pending',
        NEW.tracking_number,
        NEW.shipping_address,
        NEW.shipping_city,
        NEW.shipping_country,
        (SELECT phone FROM customers WHERE id = NEW.customer_id),
        NEW.shipping_cost,
        'Livraison automatique pour commande ' || NEW.order_number,
        NOW(),
        NOW()
      )
      RETURNING id INTO v_shipment_id;

      -- Copier les produits dans shipment_items
      INSERT INTO shipment_items (
        shipment_id,
        product_id,
        quantity,
        notes,
        created_at
      )
      SELECT
        v_shipment_id,
        oi.product_id,
        oi.quantity,
        oi.description,
        NOW()
      FROM order_items oi
      WHERE oi.order_id = NEW.id
      AND oi.product_id IS NOT NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
