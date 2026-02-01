/*
  # Create Products and Services Tables

  1. New Tables
    - `product_categories`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `name` (text)
      - `description` (text)
      - `created_at` (timestamptz)

    - `products`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `type` (text) - 'product' or 'service'
      - `category_id` (uuid, foreign key to product_categories)
      - `name` (text)
      - `reference` (text) - SKU or reference code
      - `description` (text)
      - `unit` (text) - unit of measure (piece, kg, hour, etc.)
      - `purchase_price` (numeric) - prix d'achat/coût
      - `selling_price` (numeric) - prix de vente
      - `margin_amount` (numeric) - marge en montant (calculated)
      - `margin_percentage` (numeric) - marge en pourcentage (calculated)
      - `vat_rate` (numeric) - taux de TVA
      - `status` (text) - 'active', 'inactive'
      - `image_url` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their company's data
*/

CREATE TABLE IF NOT EXISTS product_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company's categories"
  ON product_categories
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create categories for their company"
  ON product_categories
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's categories"
  ON product_categories
  FOR UPDATE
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

CREATE POLICY "Users can delete their company's categories"
  ON product_categories
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  type text NOT NULL CHECK (type IN ('product', 'service')),
  category_id uuid REFERENCES product_categories(id),
  name text NOT NULL,
  reference text,
  description text,
  unit text DEFAULT 'unité',
  purchase_price numeric(15,2) DEFAULT 0 CHECK (purchase_price >= 0),
  selling_price numeric(15,2) DEFAULT 0 CHECK (selling_price >= 0),
  margin_amount numeric(15,2) GENERATED ALWAYS AS (selling_price - purchase_price) STORED,
  margin_percentage numeric(5,2) GENERATED ALWAYS AS (
    CASE 
      WHEN purchase_price > 0 THEN ((selling_price - purchase_price) / purchase_price * 100)
      ELSE 0
    END
  ) STORED,
  vat_rate numeric(5,2) DEFAULT 18.00,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  image_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company's products"
  ON products
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create products for their company"
  ON products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's products"
  ON products
  FOR UPDATE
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

CREATE POLICY "Users can delete their company's products"
  ON products
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_products_company_id ON products(company_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_type ON products(type);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_product_categories_company_id ON product_categories(company_id);