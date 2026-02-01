/*
  # Create Stock and Shipment Item Tables

  1. New Tables
    - `shipment_items`
      - Items in shipments
      - `id` (uuid, primary key)
      - `shipment_id` (uuid, references shipments)
      - `product_id` (uuid, references products)
      - `quantity` (numeric)
      
    - `supplier_invoice_items`
      - Line items in supplier invoices
      - `id` (uuid, primary key)
      - `supplier_invoice_id` (uuid, references supplier_invoices)
      - `product_id` (uuid, references products)
      - `quantity` (numeric)
      - `unit_price` (numeric)
      
    - `expense_items`
      - Line items in expense reports
      - `id` (uuid, primary key)
      - `expense_report_id` (uuid, references expense_reports)
      - `description` (text)
      - `amount` (numeric)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for company access
*/

-- Shipment Items
CREATE TABLE IF NOT EXISTS shipment_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid REFERENCES shipments(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  quantity numeric(10,2) NOT NULL,
  unit_price numeric(15,2),
  total_price numeric(15,2),
  weight numeric(10,2),
  dimensions text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shipment_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shipment items inherit shipment access"
  ON shipment_items FOR SELECT
  TO authenticated
  USING (
    shipment_id IN (
      SELECT id FROM shipments WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Company members can manage shipment items"
  ON shipment_items FOR ALL
  TO authenticated
  USING (
    shipment_id IN (
      SELECT id FROM shipments WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Supplier Invoice Items
CREATE TABLE IF NOT EXISTS supplier_invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_invoice_id uuid REFERENCES supplier_invoices(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  description text NOT NULL,
  quantity numeric(10,2) NOT NULL,
  unit_price numeric(15,2) NOT NULL,
  tax_rate numeric(5,2) DEFAULT 0,
  tax_amount numeric(15,2) DEFAULT 0,
  discount_rate numeric(5,2) DEFAULT 0,
  discount_amount numeric(15,2) DEFAULT 0,
  total_amount numeric(15,2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE supplier_invoice_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Supplier invoice items inherit invoice access"
  ON supplier_invoice_items FOR SELECT
  TO authenticated
  USING (
    supplier_invoice_id IN (
      SELECT id FROM supplier_invoices WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Company members can manage supplier invoice items"
  ON supplier_invoice_items FOR ALL
  TO authenticated
  USING (
    supplier_invoice_id IN (
      SELECT id FROM supplier_invoices WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Expense Items
CREATE TABLE IF NOT EXISTS expense_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_report_id uuid REFERENCES expense_reports(id) ON DELETE CASCADE,
  category text NOT NULL,
  description text NOT NULL,
  amount numeric(15,2) NOT NULL,
  currency text DEFAULT 'XOF',
  expense_date date NOT NULL,
  receipt_url text,
  is_billable boolean DEFAULT false,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE expense_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Expense items inherit report access"
  ON expense_items FOR SELECT
  TO authenticated
  USING (
    expense_report_id IN (
      SELECT id FROM expense_reports WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Company members can manage expense items"
  ON expense_items FOR ALL
  TO authenticated
  USING (
    expense_report_id IN (
      SELECT id FROM expense_reports WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_shipment_items_shipment ON shipment_items(shipment_id);
CREATE INDEX IF NOT EXISTS idx_shipment_items_product ON shipment_items(product_id);
CREATE INDEX IF NOT EXISTS idx_supplier_invoice_items_invoice ON supplier_invoice_items(supplier_invoice_id);
CREATE INDEX IF NOT EXISTS idx_supplier_invoice_items_product ON supplier_invoice_items(product_id);
CREATE INDEX IF NOT EXISTS idx_expense_items_report ON expense_items(expense_report_id);