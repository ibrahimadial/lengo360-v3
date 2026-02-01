/*
  # Create orders tables

  1. New Tables
    - `orders`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `order_type` (text) - Type: internal, supplier
      - `customer_id` (uuid, references customers) - Pour commande interne
      - `supplier_id` (uuid, references customers) - Pour commande fournisseur
      - `order_number` (text, unique) - Numéro de commande auto-généré
      - `title` (text) - Titre de la commande
      - `description` (text) - Description
      - `status` (text) - État: draft, pending, confirmed, processing, shipped, delivered, cancelled, archived
      - `order_date` (date) - Date de commande
      - `expected_delivery_date` (date) - Date de livraison prévue
      - `actual_delivery_date` (date) - Date de livraison réelle
      - `subtotal` (numeric) - Sous-total HT
      - `tax_amount` (numeric) - Montant TVA
      - `discount_amount` (numeric) - Montant remise
      - `shipping_cost` (numeric) - Frais de livraison
      - `total_amount` (numeric) - Montant total TTC
      - `currency` (text) - Devise (GNF par défaut)
      - `payment_method` (text) - Méthode de paiement
      - `payment_status` (text) - État paiement: unpaid, partial, paid
      - `shipping_address` (text) - Adresse de livraison
      - `shipping_city` (text) - Ville de livraison
      - `shipping_country` (text) - Pays de livraison
      - `notes` (text) - Notes
      - `internal_notes` (text) - Notes internes
      - `tracking_number` (text) - Numéro de suivi
      - `created_by` (uuid, references auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `order_items`
      - `id` (uuid, primary key)
      - `order_id` (uuid, references orders)
      - `item_type` (text) - Type: product ou service
      - `name` (text) - Nom du produit/service
      - `description` (text) - Description
      - `quantity` (numeric) - Quantité
      - `unit_price` (numeric) - Prix unitaire HT
      - `tax_rate` (numeric) - Taux de TVA (%)
      - `discount_rate` (numeric) - Taux de remise (%)
      - `total` (numeric) - Total ligne
      - `order_index` (integer) - Ordre d'affichage
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users to manage their company's orders
*/

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  order_type text NOT NULL DEFAULT 'internal',
  customer_id uuid REFERENCES customers(id) ON DELETE RESTRICT,
  supplier_id uuid REFERENCES customers(id) ON DELETE RESTRICT,
  order_number text UNIQUE NOT NULL,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'draft',
  order_date date NOT NULL DEFAULT CURRENT_DATE,
  expected_delivery_date date,
  actual_delivery_date date,
  subtotal numeric(15,2) NOT NULL DEFAULT 0,
  tax_amount numeric(15,2) NOT NULL DEFAULT 0,
  discount_amount numeric(15,2) NOT NULL DEFAULT 0,
  shipping_cost numeric(15,2) NOT NULL DEFAULT 0,
  total_amount numeric(15,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'GNF',
  payment_method text,
  payment_status text NOT NULL DEFAULT 'unpaid',
  shipping_address text,
  shipping_city text,
  shipping_country text DEFAULT 'Guinée',
  notes text,
  internal_notes text,
  tracking_number text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_order_type CHECK (order_type IN ('internal', 'supplier')),
  CONSTRAINT valid_status CHECK (status IN ('draft', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'archived')),
  CONSTRAINT valid_payment_status CHECK (payment_status IN ('unpaid', 'partial', 'paid'))
);

-- Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_type text NOT NULL DEFAULT 'product',
  name text NOT NULL,
  description text,
  quantity numeric(10,2) NOT NULL DEFAULT 1,
  unit_price numeric(15,2) NOT NULL DEFAULT 0,
  tax_rate numeric(5,2) NOT NULL DEFAULT 0,
  discount_rate numeric(5,2) NOT NULL DEFAULT 0,
  total numeric(15,2) NOT NULL DEFAULT 0,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT valid_item_type CHECK (item_type IN ('product', 'service'))
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_orders_company_id ON orders(company_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_supplier_id ON orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_type ON orders(order_type);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- Enable Row Level Security
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for orders table
CREATE POLICY "Users can view their company's orders"
  ON orders FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create orders for their company"
  ON orders FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's orders"
  ON orders FOR UPDATE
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

CREATE POLICY "Users can delete their company's orders"
  ON orders FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS Policies for order_items table
CREATE POLICY "Users can view order items of their company's orders"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    order_id IN (
      SELECT id FROM orders WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create order items for their company's orders"
  ON order_items FOR INSERT
  TO authenticated
  WITH CHECK (
    order_id IN (
      SELECT id FROM orders WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update order items of their company's orders"
  ON order_items FOR UPDATE
  TO authenticated
  USING (
    order_id IN (
      SELECT id FROM orders WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    order_id IN (
      SELECT id FROM orders WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete order items of their company's orders"
  ON order_items FOR DELETE
  TO authenticated
  USING (
    order_id IN (
      SELECT id FROM orders WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Create trigger for orders table
DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;
CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
