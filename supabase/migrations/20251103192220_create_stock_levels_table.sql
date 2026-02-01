/*
  # Create Stock Levels Table

  1. New Tables
    - `stock_levels`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `product_id` (uuid, foreign key to products)
      - `warehouse_id` (uuid, foreign key to warehouses)
      - `quantity` (numeric) - Current quantity in stock
      - `min_quantity` (numeric) - Minimum threshold for reorder
      - `max_quantity` (numeric) - Maximum stock level
      - `reorder_point` (numeric) - Point at which to reorder
      - `reorder_quantity` (numeric) - Quantity to reorder
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `stock_levels` table
    - Add policy for authenticated users to read stock levels from their company
    - Add policy for authenticated users to insert stock levels for their company
    - Add policy for authenticated users to update stock levels from their company
    - Add policy for authenticated users to delete stock levels from their company

  3. Important Notes
    - Unique constraint on (company_id, product_id, warehouse_id)
    - Stock levels are automatically updated via triggers when movements occur
*/

CREATE TABLE IF NOT EXISTS stock_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  product_id uuid REFERENCES products(id) NOT NULL,
  warehouse_id uuid REFERENCES warehouses(id) NOT NULL,
  quantity numeric DEFAULT 0,
  min_quantity numeric DEFAULT 0,
  max_quantity numeric,
  reorder_point numeric DEFAULT 0,
  reorder_quantity numeric DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, product_id, warehouse_id)
);

ALTER TABLE stock_levels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view stock levels from their company"
  ON stock_levels FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert stock levels for their company"
  ON stock_levels FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update stock levels from their company"
  ON stock_levels FOR UPDATE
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

CREATE POLICY "Users can delete stock levels from their company"
  ON stock_levels FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
