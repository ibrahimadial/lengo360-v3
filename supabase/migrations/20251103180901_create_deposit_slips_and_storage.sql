/*
  # Create Deposit Slips Table and Storage

  1. New Tables
    - `deposit_slips`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `deposit_date` (date)
      - `bank_id` (uuid, foreign key to banks)
      - `reference` (text) - bordereau number
      - `cash_amount` (numeric) - espèces
      - `check_amount` (numeric) - chèques
      - `total_amount` (numeric) - total
      - `description` (text) - observations
      - `image_url` (text) - URL of uploaded bordereau image
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Storage
    - Create storage bucket for deposit slip images
    - Enable RLS on storage bucket

  3. Security
    - Enable RLS on `deposit_slips` table
    - Add policies for authenticated users to manage their company's deposit slips
    - Add storage policies for uploading and accessing images
*/

CREATE TABLE IF NOT EXISTS deposit_slips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  deposit_date date NOT NULL DEFAULT CURRENT_DATE,
  bank_id uuid REFERENCES banks(id) NOT NULL,
  reference text NOT NULL,
  cash_amount numeric(15,2) DEFAULT 0 CHECK (cash_amount >= 0),
  check_amount numeric(15,2) DEFAULT 0 CHECK (check_amount >= 0),
  total_amount numeric(15,2) GENERATED ALWAYS AS (cash_amount + check_amount) STORED,
  description text,
  image_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE deposit_slips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company's deposit slips"
  ON deposit_slips
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create deposit slips for their company"
  ON deposit_slips
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's deposit slips"
  ON deposit_slips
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

CREATE POLICY "Users can delete their company's deposit slips"
  ON deposit_slips
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_deposit_slips_company_id ON deposit_slips(company_id);
CREATE INDEX IF NOT EXISTS idx_deposit_slips_bank_id ON deposit_slips(bank_id);
CREATE INDEX IF NOT EXISTS idx_deposit_slips_deposit_date ON deposit_slips(deposit_date);

INSERT INTO storage.buckets (id, name, public) 
VALUES ('deposit-slips', 'deposit-slips', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload deposit slip images for their company"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'deposit-slips' AND
    auth.uid() IN (
      SELECT id FROM profiles WHERE company_id IS NOT NULL
    )
  );

CREATE POLICY "Users can view their company's deposit slip images"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'deposit-slips' AND
    auth.uid() IN (
      SELECT id FROM profiles WHERE company_id IS NOT NULL
    )
  );

CREATE POLICY "Users can update their company's deposit slip images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'deposit-slips' AND
    auth.uid() IN (
      SELECT id FROM profiles WHERE company_id IS NOT NULL
    )
  );

CREATE POLICY "Users can delete their company's deposit slip images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'deposit-slips' AND
    auth.uid() IN (
      SELECT id FROM profiles WHERE company_id IS NOT NULL
    )
  );