/*
  # Create Supplier Invoices Table

  1. New Tables
    - `supplier_invoices`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `supplier_id` (uuid, references customers where type='fournisseur')
      - `invoice_number` (text, unique per company)
      - `invoice_date` (date)
      - `due_date` (date)
      - `title` (text)
      - `description` (text)
      - `status` (text: draft, received, validated, paid, partially_paid, cancelled)
      - `payment_method` (text: virement, especes, cheque, mobile_money)
      - `total_amount` (numeric)
      - `amount_paid` (numeric, default 0)
      - `amount_due` (numeric, generated)
      - `currency` (text, default 'GNF')
      - `notes` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `supplier_invoice_items`
      - `id` (uuid, primary key)
      - `invoice_id` (uuid, references supplier_invoices)
      - `description` (text)
      - `quantity` (numeric)
      - `unit_price` (numeric)
      - `total` (numeric, generated)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users to manage their company's supplier invoices
*/

-- Create supplier_invoices table
CREATE TABLE IF NOT EXISTS supplier_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  supplier_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  invoice_number text NOT NULL,
  invoice_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'received', 'validated', 'paid', 'partially_paid', 'cancelled')),
  payment_method text CHECK (payment_method IN ('virement', 'especes', 'cheque', 'mobile_money')),
  total_amount numeric(15,2) NOT NULL DEFAULT 0,
  amount_paid numeric(15,2) NOT NULL DEFAULT 0,
  amount_due numeric(15,2) GENERATED ALWAYS AS (total_amount - amount_paid) STORED,
  currency text NOT NULL DEFAULT 'GNF',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, invoice_number)
);

-- Create supplier_invoice_items table
CREATE TABLE IF NOT EXISTS supplier_invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES supplier_invoices(id) ON DELETE CASCADE NOT NULL,
  description text NOT NULL,
  quantity numeric(15,2) NOT NULL DEFAULT 1,
  unit_price numeric(15,2) NOT NULL DEFAULT 0,
  total numeric(15,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE supplier_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_invoice_items ENABLE ROW LEVEL SECURITY;

-- Policies for supplier_invoices
CREATE POLICY "Users can view own company supplier invoices"
  ON supplier_invoices FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create supplier invoices for own company"
  ON supplier_invoices FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company supplier invoices"
  ON supplier_invoices FOR UPDATE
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

CREATE POLICY "Users can delete own company supplier invoices"
  ON supplier_invoices FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Policies for supplier_invoice_items
CREATE POLICY "Users can view items of own company supplier invoices"
  ON supplier_invoice_items FOR SELECT
  TO authenticated
  USING (
    invoice_id IN (
      SELECT id FROM supplier_invoices WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create items for own company supplier invoices"
  ON supplier_invoice_items FOR INSERT
  TO authenticated
  WITH CHECK (
    invoice_id IN (
      SELECT id FROM supplier_invoices WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update items of own company supplier invoices"
  ON supplier_invoice_items FOR UPDATE
  TO authenticated
  USING (
    invoice_id IN (
      SELECT id FROM supplier_invoices WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    invoice_id IN (
      SELECT id FROM supplier_invoices WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete items of own company supplier invoices"
  ON supplier_invoice_items FOR DELETE
  TO authenticated
  USING (
    invoice_id IN (
      SELECT id FROM supplier_invoices WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_supplier_invoices_company ON supplier_invoices(company_id);
CREATE INDEX IF NOT EXISTS idx_supplier_invoices_supplier ON supplier_invoices(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_invoices_status ON supplier_invoices(status);
CREATE INDEX IF NOT EXISTS idx_supplier_invoice_items_invoice ON supplier_invoice_items(invoice_id);