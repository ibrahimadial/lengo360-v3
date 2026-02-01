/*
  # Mise à jour du trigger de création automatique de facture
  
  1. Modifications
    - Copier tous les champs des order_items vers invoice_items
    - Inclure item_type, name, discount_rate, order_index, total, updated_at
    
  2. Résultat
    - Les factures créées automatiquement auront tous les détails des items de commande
*/

CREATE OR REPLACE FUNCTION create_invoice_from_confirmed_order()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int := 30;
BEGIN
  IF NEW.status = 'confirmed' AND OLD.status != 'confirmed' THEN
    
    IF NOT EXISTS (SELECT 1 FROM invoices WHERE order_id = NEW.id) THEN

      SELECT 'INV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
        SELECT COUNT(*) + 1
        FROM invoices
        WHERE company_id = NEW.company_id
        AND DATE(created_at) = CURRENT_DATE
      )::text, 4, '0')
      INTO v_invoice_number;

      v_due_date := CURRENT_DATE + INTERVAL '1 day' * v_payment_days;

      INSERT INTO invoices (
        company_id,
        customer_id,
        invoice_number,
        title,
        issue_date,
        due_date,
        status,
        subtotal,
        tax_amount,
        total_amount,
        amount_paid,
        balance_due,
        notes,
        payment_method,
        order_id,
        created_at,
        updated_at
      )
      VALUES (
        NEW.company_id,
        NEW.customer_id,
        v_invoice_number,
        COALESCE(NEW.title, 'Facture commande - ' || NEW.order_number),
        CURRENT_DATE,
        v_due_date,
        'draft',
        NEW.subtotal,
        NEW.tax_amount,
        NEW.total_amount,
        0,
        NEW.total_amount,
        NEW.notes,
        NEW.payment_method,
        NEW.id,
        NOW(),
        NOW()
      )
      RETURNING id INTO v_invoice_id;

      -- Copier tous les items avec toutes les colonnes
      INSERT INTO invoice_items (
        invoice_id,
        item_type,
        name,
        product_id,
        description,
        quantity,
        unit_price,
        tax_rate,
        discount_rate,
        amount,
        total,
        order_index,
        created_at,
        updated_at
      )
      SELECT
        v_invoice_id,
        COALESCE(oi.item_type, 'product'),
        COALESCE(oi.name, oi.description),
        oi.product_id,
        oi.description,
        oi.quantity,
        oi.unit_price,
        COALESCE(oi.tax_rate, 0),
        COALESCE(oi.discount_rate, 0),
        oi.amount,
        COALESCE(oi.total, oi.amount),
        COALESCE(oi.order_index, 0),
        NOW(),
        NOW()
      FROM order_items oi
      WHERE oi.order_id = NEW.id
      ORDER BY oi.order_index;

      -- Mettre à jour la commande avec l'ID de la facture
      UPDATE orders SET invoice_id = v_invoice_id WHERE id = NEW.id;

    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
