/*
  # Create banks table for local bank management

  1. New Tables
    - `banks`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `bank_name` (text) - Nom de la banque
      - `bank_code` (text) - Code banque
      - `account_number` (text) - Numéro de compte
      - `iban` (text) - IBAN
      - `swift_bic` (text) - Code SWIFT/BIC
      - `branch` (text) - Agence
      - `account_holder` (text) - Titulaire du compte
      - `currency` (text) - Devise du compte
      - `status` (text) - Statut: active, inactive
      - `is_default` (boolean) - Compte par défaut
      - `notes` (text) - Notes
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `banks` table
    - Add policies for authenticated users to manage their company's banks
*/

CREATE TABLE IF NOT EXISTS banks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  bank_name text NOT NULL,
  bank_code text,
  account_number text,
  iban text,
  swift_bic text,
  branch text,
  account_holder text,
  currency text NOT NULL DEFAULT 'GNF',
  status text NOT NULL DEFAULT 'active',
  is_default boolean DEFAULT false,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_status CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX IF NOT EXISTS idx_banks_company_id ON banks(company_id);
CREATE INDEX IF NOT EXISTS idx_banks_status ON banks(status);

ALTER TABLE banks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company's banks"
  ON banks FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create banks for their company"
  ON banks FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's banks"
  ON banks FOR UPDATE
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

CREATE POLICY "Users can delete their company's banks"
  ON banks FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS update_banks_updated_at ON banks;
CREATE TRIGGER update_banks_updated_at
  BEFORE UPDATE ON banks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
