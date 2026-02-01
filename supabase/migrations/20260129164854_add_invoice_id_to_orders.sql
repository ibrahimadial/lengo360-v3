/*
  # Ajouter la relation invoice_id à la table orders

  1. Modifications
    - Ajouter la colonne `invoice_id` à la table `orders`
    - Créer une foreign key vers `invoices(id)`
    - Mettre à jour le trigger pour établir la relation bidirectionnelle
    
  2. Sécurité
    - La colonne peut être NULL car toutes les commandes n'ont pas forcément de facture
    - Foreign key avec ON DELETE SET NULL pour ne pas bloquer la suppression de factures
*/

-- Ajouter la colonne invoice_id si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'invoice_id'
  ) THEN
    ALTER TABLE orders ADD COLUMN invoice_id uuid REFERENCES invoices(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_orders_invoice_id ON orders(invoice_id);
  END IF;
END $$;

-- Mettre à jour la fonction pour établir la relation bidirectionnelle
CREATE OR REPLACE FUNCTION create_invoice_from_confirmed_order()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int := 30;
BEGIN
  -- Vérifier si le statut est passé à 'confirmed' et qu'il n'y a pas déjà de facture
  IF NEW.status = 'confirmed' AND OLD.status != 'confirmed' THEN
    
    -- Vérifier si une facture existe déjà pour cette commande
    IF NOT EXISTS (SELECT 1 FROM invoices WHERE order_id = NEW.id) THEN

      -- Générer le numéro de facture
      SELECT 'FAC-' || TO_CHAR(NOW(), 'YYYYMM') || '-' || LPAD((
        SELECT COUNT(*) + 1
        FROM invoices
        WHERE company_id = NEW.company_id
        AND TO_CHAR(created_at, 'YYYYMM') = TO_CHAR(NOW(), 'YYYYMM')
      )::text, 4, '0')
      INTO v_invoice_number;

      -- Calculer la date d'échéance
      v_due_date := CURRENT_DATE + INTERVAL '1 day' * v_payment_days;

      -- Créer la facture
      INSERT INTO invoices (
        company_id,
        customer_id,
        invoice_number,
        title,
        description,
        issue_date,
        due_date,
        status,
        currency,
        subtotal,
        tax_amount,
        discount_amount,
        total_amount,
        amount_paid,
        amount_due,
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
        NEW.description,
        CURRENT_DATE,
        v_due_date,
        'draft',
        NEW.currency,
        NEW.subtotal,
        NEW.tax_amount,
        NEW.discount_amount,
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

      -- Mettre à jour la commande avec l'invoice_id
      UPDATE orders SET invoice_id = v_invoice_id WHERE id = NEW.id;

      -- Copier les items de la commande vers la facture
      INSERT INTO invoice_items (
        invoice_id,
        product_id,
        name,
        description,
        quantity,
        unit_price,
        tax_rate,
        discount_rate,
        order_index,
        created_at,
        updated_at
      )
      SELECT
        v_invoice_id,
        oi.product_id,
        oi.name,
        oi.description,
        oi.quantity,
        oi.unit_price,
        oi.tax_rate,
        oi.discount_rate,
        oi.order_index,
        NOW(),
        NOW()
      FROM order_items oi
      WHERE oi.order_id = NEW.id;

    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recréer le trigger
DROP TRIGGER IF EXISTS order_confirmed_create_invoice ON orders;
CREATE TRIGGER order_confirmed_create_invoice
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION create_invoice_from_confirmed_order();