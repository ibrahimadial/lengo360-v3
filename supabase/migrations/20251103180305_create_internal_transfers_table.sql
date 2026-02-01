/*
  # Create Internal Transfers Table

  1. New Tables
    - `internal_transfers`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `transfer_date` (date)
      - `reference` (text)
      - `from_account_type` (text) - 'cash' or 'bank'
      - `from_account_id` (uuid) - nullable, references banks table if type is bank
      - `to_account_type` (text) - 'cash' or 'bank'
      - `to_account_id` (uuid) - nullable, references banks table if type is bank
      - `amount` (numeric)
      - `description` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `internal_transfers` table
    - Add policies for authenticated users to manage their company's transfers
*/

CREATE TABLE IF NOT EXISTS internal_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  transfer_date date NOT NULL DEFAULT CURRENT_DATE,
  reference text NOT NULL,
  from_account_type text NOT NULL CHECK (from_account_type IN ('cash', 'bank')),
  from_account_id uuid REFERENCES banks(id),
  to_account_type text NOT NULL CHECK (to_account_type IN ('cash', 'bank')),
  to_account_id uuid REFERENCES banks(id),
  amount numeric(15,2) NOT NULL CHECK (amount > 0),
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE internal_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company's internal transfers"
  ON internal_transfers
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create internal transfers for their company"
  ON internal_transfers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's internal transfers"
  ON internal_transfers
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

CREATE POLICY "Users can delete their company's internal transfers"
  ON internal_transfers
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_internal_transfers_company_id ON internal_transfers(company_id);
CREATE INDEX IF NOT EXISTS idx_internal_transfers_transfer_date ON internal_transfers(transfer_date);