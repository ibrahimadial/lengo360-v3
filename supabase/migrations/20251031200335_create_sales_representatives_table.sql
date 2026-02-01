/*
  # Create Sales Representatives Table

  1. New Tables
    - `sales_representatives`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `name` (text): Name of the sales representative
      - `email` (text): Email address
      - `phone` (text): Phone number
      - `active` (boolean): Whether the rep is active
      - `created_at` (timestamptz): Creation timestamp
      - `updated_at` (timestamptz): Last update timestamp
      
  2. Security
    - Enable RLS on `sales_representatives` table
    - Add policies for authenticated users to manage their company's sales reps
    
  3. Notes
    - Sales representatives are linked to companies
    - Only active representatives should appear in selection lists
*/

-- Create sales_representatives table
CREATE TABLE IF NOT EXISTS sales_representatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE sales_representatives ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their company's sales reps"
  ON sales_representatives FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert sales reps for their company"
  ON sales_representatives FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's sales reps"
  ON sales_representatives FOR UPDATE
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

CREATE POLICY "Users can delete their company's sales reps"
  ON sales_representatives FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_sales_reps_company_id ON sales_representatives(company_id);
CREATE INDEX IF NOT EXISTS idx_sales_reps_active ON sales_representatives(active) WHERE active = true;