/*
  # Create Warehouses Table

  1. New Tables
    - `warehouses`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `name` (text) - Warehouse name
      - `code` (text) - Unique warehouse code
      - `address` (text) - Physical address
      - `city` (text) - City
      - `country` (text) - Country
      - `phone` (text) - Contact phone
      - `email` (text) - Contact email
      - `manager_name` (text) - Warehouse manager name
      - `capacity` (numeric) - Storage capacity
      - `status` (text) - active/inactive
      - `notes` (text) - Additional notes
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `warehouses` table
    - Add policy for authenticated users to read warehouses from their company
    - Add policy for authenticated users to insert warehouses for their company
    - Add policy for authenticated users to update warehouses from their company
    - Add policy for authenticated users to delete warehouses from their company
*/

CREATE TABLE IF NOT EXISTS warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  name text NOT NULL,
  code text NOT NULL,
  address text,
  city text,
  country text DEFAULT 'Guinée',
  phone text,
  email text,
  manager_name text,
  capacity numeric,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, code)
);

ALTER TABLE warehouses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view warehouses from their company"
  ON warehouses FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert warehouses for their company"
  ON warehouses FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update warehouses from their company"
  ON warehouses FOR UPDATE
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

CREATE POLICY "Users can delete warehouses from their company"
  ON warehouses FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
