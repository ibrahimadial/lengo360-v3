/*
  # Create Stock Movements Table

  1. New Tables
    - `stock_movements`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `product_id` (uuid, foreign key to products)
      - `warehouse_id` (uuid, foreign key to warehouses)
      - `movement_type` (text) - in/out/transfer/adjustment
      - `quantity` (numeric) - Quantity moved
      - `unit_cost` (numeric) - Cost per unit
      - `reference` (text) - Reference document
      - `from_warehouse_id` (uuid) - Source warehouse for transfers
      - `to_warehouse_id` (uuid) - Destination warehouse for transfers
      - `notes` (text) - Additional notes
      - `created_by` (uuid, foreign key to auth.users)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `stock_movements` table
    - Add policy for authenticated users to read movements from their company
    - Add policy for authenticated users to insert movements for their company
    - Add policy for authenticated users to update movements from their company
    - Add policy for authenticated users to delete movements from their company
*/

CREATE TABLE IF NOT EXISTS stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  product_id uuid REFERENCES products(id) NOT NULL,
  warehouse_id uuid REFERENCES warehouses(id) NOT NULL,
  movement_type text NOT NULL CHECK (movement_type IN ('in', 'out', 'transfer', 'adjustment')),
  quantity numeric NOT NULL,
  unit_cost numeric DEFAULT 0,
  reference text,
  from_warehouse_id uuid REFERENCES warehouses(id),
  to_warehouse_id uuid REFERENCES warehouses(id),
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view stock movements from their company"
  ON stock_movements FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert stock movements for their company"
  ON stock_movements FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update stock movements from their company"
  ON stock_movements FOR UPDATE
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

CREATE POLICY "Users can delete stock movements from their company"
  ON stock_movements FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
