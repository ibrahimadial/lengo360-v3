/*
  # Workflow automatisé pour les commandes (produits et services)

  1. Nouvelle colonne
    - `delivery_method` dans orders : physical, digital, mixed
    
  2. Nouvelle table
    - `digital_deliveries` : Livraisons en ligne pour les services
      - Liens de téléchargement
      - Accès aux services en ligne
      - Dates d'activation

  3. Triggers
    - Commande confirmée → Création automatique de facture
    - Commande en traitement → Déduction du stock (produits uniquement)
    - Commande expédiée → Création de livraison (physique ou digitale selon le type)

  4. Sécurité
    - RLS activé sur digital_deliveries
    - Policies pour les utilisateurs authentifiés
*/

-- ============================================================================
-- 1. AJOUTER LA COLONNE DELIVERY_METHOD À LA TABLE ORDERS
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'delivery_method'
  ) THEN
    ALTER TABLE orders ADD COLUMN delivery_method text DEFAULT 'physical'
      CHECK (delivery_method IN ('physical', 'digital', 'mixed'));
  END IF;
END $$;

-- ============================================================================
-- 2. CRÉER LA TABLE POUR LES LIVRAISONS DIGITALES
-- ============================================================================
CREATE TABLE IF NOT EXISTS digital_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  order_id uuid REFERENCES orders(id) NOT NULL,
  customer_id uuid REFERENCES customers(id) NOT NULL,
  delivery_number text NOT NULL,
  service_name text NOT NULL,
  service_description text,
  access_type text NOT NULL CHECK (access_type IN ('download', 'online_access', 'license_key', 'credentials')),
  download_link text,
  access_url text,
  license_key text,
  username text,
  password_encrypted text,
  activation_date timestamptz,
  expiration_date timestamptz,
  download_limit integer DEFAULT 0,
  download_count integer DEFAULT 0,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'expired', 'revoked')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, delivery_number)
);

CREATE INDEX IF NOT EXISTS idx_digital_deliveries_company_id ON digital_deliveries(company_id);
CREATE INDEX IF NOT EXISTS idx_digital_deliveries_order_id ON digital_deliveries(order_id);
CREATE INDEX IF NOT EXISTS idx_digital_deliveries_customer_id ON digital_deliveries(customer_id);

ALTER TABLE digital_deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view digital deliveries from their company"
  ON digital_deliveries FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert digital deliveries for their company"
  ON digital_deliveries FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update digital deliveries from their company"
  ON digital_deliveries FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete digital deliveries from their company"
  ON digital_deliveries FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- ============================================================================
-- 3. FONCTION: CRÉER UNE FACTURE AUTOMATIQUEMENT QUAND LA COMMANDE EST CONFIRMÉE
-- ============================================================================
CREATE OR REPLACE FUNCTION create_invoice_from_confirmed_order()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int := 30; -- Par défaut 30 jours
BEGIN
  -- Vérifier si le statut est passé à 'confirmed' et qu'il n'y a pas déjà de facture
  IF NEW.status = 'confirmed' AND OLD.status != 'confirmed' THEN
    
    -- Vérifier si une facture existe déjà pour cette commande
    IF NOT EXISTS (SELECT 1 FROM invoices WHERE order_id = NEW.id) THEN

      -- Générer le numéro de facture
      SELECT 'INV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
        SELECT COUNT(*) + 1
        FROM invoices
        WHERE company_id = NEW.company_id
        AND DATE(created_at) = CURRENT_DATE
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

DROP TRIGGER IF EXISTS order_confirmed_create_invoice ON orders;
CREATE TRIGGER order_confirmed_create_invoice
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION create_invoice_from_confirmed_order();

-- ============================================================================
-- 4. FONCTION: DÉDUIRE LE STOCK QUAND LA COMMANDE PASSE EN TRAITEMENT
-- ============================================================================
CREATE OR REPLACE FUNCTION deduct_stock_when_order_processing()
RETURNS TRIGGER AS $$
DECLARE
  v_item RECORD;
  v_product RECORD;
  v_warehouse_id uuid;
BEGIN
  -- Vérifier si le statut est passé à 'processing'
  IF NEW.status = 'processing' AND OLD.status != 'processing' THEN
    
    -- Obtenir le warehouse principal de la compagnie (ou le premier disponible)
    SELECT id INTO v_warehouse_id
    FROM warehouses
    WHERE company_id = NEW.company_id
    ORDER BY created_at
    LIMIT 1;

    -- Parcourir tous les items de type 'product' de la commande
    FOR v_item IN
      SELECT oi.*, p.id as product_id, p.name as product_name
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = NEW.id
      AND oi.item_type = 'product'
      AND oi.product_id IS NOT NULL
    LOOP
      -- Créer un mouvement de stock (sortie)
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

      -- Mettre à jour le niveau de stock
      UPDATE stock_levels
      SET 
        quantity = quantity - v_item.quantity,
        updated_at = NOW()
      WHERE company_id = NEW.company_id
      AND product_id = v_item.product_id
      AND warehouse_id = v_warehouse_id;

      -- Si le niveau de stock n'existe pas, le créer avec une quantité négative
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

DROP TRIGGER IF EXISTS order_processing_deduct_stock ON orders;
CREATE TRIGGER order_processing_deduct_stock
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION deduct_stock_when_order_processing();

-- ============================================================================
-- 5. FONCTION: CRÉER LA LIVRAISON QUAND LA COMMANDE EST EXPÉDIÉE
-- ============================================================================
CREATE OR REPLACE FUNCTION create_delivery_when_order_shipped()
RETURNS TRIGGER AS $$
DECLARE
  v_shipment_id uuid;
  v_shipment_number text;
  v_delivery_number text;
  v_has_products boolean := false;
  v_has_services boolean := false;
  v_item RECORD;
BEGIN
  -- Vérifier si le statut est passé à 'shipped'
  IF NEW.status = 'shipped' AND OLD.status != 'shipped' THEN
    
    -- Déterminer le type de delivery_method basé sur les items
    SELECT 
      EXISTS(SELECT 1 FROM order_items WHERE order_id = NEW.id AND item_type = 'product') INTO v_has_products;
    SELECT 
      EXISTS(SELECT 1 FROM order_items WHERE order_id = NEW.id AND item_type = 'service') INTO v_has_services;

    -- Mettre à jour la colonne delivery_method si nécessaire
    IF v_has_products AND v_has_services THEN
      UPDATE orders SET delivery_method = 'mixed' WHERE id = NEW.id;
    ELSIF v_has_services THEN
      UPDATE orders SET delivery_method = 'digital' WHERE id = NEW.id;
    ELSE
      UPDATE orders SET delivery_method = 'physical' WHERE id = NEW.id;
    END IF;

    -- LIVRAISON PHYSIQUE: Créer un shipment si la commande contient des produits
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
      AND oi.item_type = 'product'
      AND oi.product_id IS NOT NULL;
    END IF;

    -- LIVRAISON DIGITALE: Créer des digital_deliveries si la commande contient des services
    IF v_has_services THEN
      FOR v_item IN
        SELECT *
        FROM order_items
        WHERE order_id = NEW.id
        AND item_type = 'service'
      LOOP
        -- Générer le numéro de livraison digitale
        SELECT 'DIG-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
          SELECT COUNT(*) + 1
          FROM digital_deliveries
          WHERE company_id = NEW.company_id
          AND DATE(created_at) = CURRENT_DATE
        )::text, 4, '0')
        INTO v_delivery_number;

        -- Créer la livraison digitale
        INSERT INTO digital_deliveries (
          company_id,
          order_id,
          customer_id,
          delivery_number,
          service_name,
          service_description,
          access_type,
          activation_date,
          status,
          notes,
          created_at,
          updated_at
        )
        VALUES (
          NEW.company_id,
          NEW.id,
          NEW.customer_id,
          v_delivery_number,
          v_item.name,
          v_item.description,
          'online_access', -- Par défaut, peut être modifié manuellement
          NOW(),
          'active',
          'Accès automatique pour commande ' || NEW.order_number,
          NOW(),
          NOW()
        );
      END LOOP;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS order_shipped_create_delivery ON orders;
CREATE TRIGGER order_shipped_create_delivery
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION create_delivery_when_order_shipped();

-- Créer le trigger pour updated_at sur digital_deliveries
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_digital_deliveries_updated_at ON digital_deliveries;
CREATE TRIGGER update_digital_deliveries_updated_at
  BEFORE UPDATE ON digital_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
