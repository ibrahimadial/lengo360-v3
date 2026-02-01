/*
  # Create Shipments Table

  1. New Tables
    - `shipments`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `shipment_number` (text) - Unique shipment reference
      - `order_id` (uuid, foreign key to orders) - Related order if applicable
      - `invoice_id` (uuid, foreign key to invoices) - Related invoice if applicable
      - `customer_id` (uuid, foreign key to customers) - Customer receiving the shipment
      - `warehouse_id` (uuid, foreign key to warehouses) - Origin warehouse
      - `shipment_date` (date) - Date of shipment
      - `expected_delivery_date` (date) - Expected delivery date
      - `actual_delivery_date` (date) - Actual delivery date
      - `status` (text) - pending/in_transit/delivered/cancelled
      - `carrier` (text) - Shipping carrier name
      - `tracking_number` (text) - Carrier tracking number
      - `shipping_method` (text) - express/standard/pickup
      - `shipping_address` (text) - Delivery address
      - `city` (text) - Delivery city
      - `country` (text) - Delivery country
      - `postal_code` (text) - Postal code
      - `contact_name` (text) - Contact person
      - `contact_phone` (text) - Contact phone
      - `contact_email` (text) - Contact email
      - `weight` (numeric) - Total weight in kg
      - `dimensions` (text) - Package dimensions
      - `shipping_cost` (numeric) - Cost of shipping
      - `notes` (text) - Additional notes
      - `created_by` (uuid, foreign key to auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `shipment_items`
      - `id` (uuid, primary key)
      - `shipment_id` (uuid, foreign key to shipments)
      - `product_id` (uuid, foreign key to products)
      - `quantity` (numeric) - Quantity shipped
      - `serial_numbers` (text[]) - Serial numbers if tracked
      - `notes` (text)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users to access data from their company

  3. Important Notes
    - Shipments track the physical delivery of products to customers
    - Can be linked to orders and invoices
    - Includes tracking information and delivery status
    - Items are tracked separately for detailed shipment contents
*/

CREATE TABLE IF NOT EXISTS shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  shipment_number text NOT NULL,
  order_id uuid REFERENCES orders(id),
  invoice_id uuid REFERENCES invoices(id),
  customer_id uuid REFERENCES customers(id) NOT NULL,
  warehouse_id uuid REFERENCES warehouses(id),
  shipment_date date DEFAULT CURRENT_DATE,
  expected_delivery_date date,
  actual_delivery_date date,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'in_transit', 'delivered', 'cancelled')),
  carrier text,
  tracking_number text,
  shipping_method text CHECK (shipping_method IN ('express', 'standard', 'pickup')),
  shipping_address text,
  city text,
  country text DEFAULT 'Guinée',
  postal_code text,
  contact_name text,
  contact_phone text,
  contact_email text,
  weight numeric DEFAULT 0,
  dimensions text,
  shipping_cost numeric DEFAULT 0,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, shipment_number)
);

CREATE TABLE IF NOT EXISTS shipment_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid REFERENCES shipments(id) ON DELETE CASCADE NOT NULL,
  product_id uuid REFERENCES products(id) NOT NULL,
  quantity numeric NOT NULL,
  serial_numbers text[],
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipment_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view shipments from their company"
  ON shipments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert shipments for their company"
  ON shipments FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update shipments from their company"
  ON shipments FOR UPDATE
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

CREATE POLICY "Users can delete shipments from their company"
  ON shipments FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view shipment items from their company"
  ON shipment_items FOR SELECT
  TO authenticated
  USING (
    shipment_id IN (
      SELECT id FROM shipments WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert shipment items for their company"
  ON shipment_items FOR INSERT
  TO authenticated
  WITH CHECK (
    shipment_id IN (
      SELECT id FROM shipments WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update shipment items from their company"
  ON shipment_items FOR UPDATE
  TO authenticated
  USING (
    shipment_id IN (
      SELECT id FROM shipments WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    shipment_id IN (
      SELECT id FROM shipments WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete shipment items from their company"
  ON shipment_items FOR DELETE
  TO authenticated
  USING (
    shipment_id IN (
      SELECT id FROM shipments WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );
