/*
  # Create Legal Module Tables

  1. New Tables
    - `contracts`
      - Legal contracts
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `contract_type` (text)
      
    - `contract_parties`
      - Parties involved in contracts
      - `id` (uuid, primary key)
      - `contract_id` (uuid, references contracts)
      - `party_name` (text)
      - `party_type` (text)
      
    - `disputes`
      - Legal disputes
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `description` (text)
      
    - `dispute_fees`
      - Fees related to disputes
      - `id` (uuid, primary key)
      - `dispute_id` (uuid, references disputes)
      - `amount` (numeric)
      
    - `law_firms`
      - Law firms
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text)
      - `contact_info` (text)
      
    - `legal_consultants`
      - Legal consultants
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text)
      
    - `legal_fees`
      - Legal fees
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `amount` (numeric)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for company access
*/

-- Contracts
CREATE TABLE IF NOT EXISTS contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  contract_type text NOT NULL,
  description text,
  contract_number text,
  start_date date,
  end_date date,
  value numeric(15,2),
  currency text DEFAULT 'XOF',
  status text DEFAULT 'draft',
  file_url text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view contracts"
  ON contracts FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage contracts"
  ON contracts FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Contract Parties
CREATE TABLE IF NOT EXISTS contract_parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid REFERENCES contracts(id) ON DELETE CASCADE,
  party_name text NOT NULL,
  party_type text NOT NULL,
  party_role text,
  contact_email text,
  contact_phone text,
  address text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE contract_parties ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Contract parties inherit contract access"
  ON contract_parties FOR SELECT
  TO authenticated
  USING (
    contract_id IN (
      SELECT id FROM contracts WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Company members can manage contract parties"
  ON contract_parties FOR ALL
  TO authenticated
  USING (
    contract_id IN (
      SELECT id FROM contracts WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Disputes
CREATE TABLE IF NOT EXISTS disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  dispute_type text NOT NULL,
  status text DEFAULT 'open',
  severity text DEFAULT 'medium',
  case_number text,
  filed_date date,
  resolution_date date,
  outcome text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view disputes"
  ON disputes FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage disputes"
  ON disputes FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Dispute Fees
CREATE TABLE IF NOT EXISTS dispute_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dispute_id uuid REFERENCES disputes(id) ON DELETE CASCADE,
  amount numeric(15,2) NOT NULL,
  fee_type text NOT NULL,
  description text,
  currency text DEFAULT 'XOF',
  paid boolean DEFAULT false,
  paid_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE dispute_fees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dispute fees inherit dispute access"
  ON dispute_fees FOR SELECT
  TO authenticated
  USING (
    dispute_id IN (
      SELECT id FROM disputes WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Company members can manage dispute fees"
  ON dispute_fees FOR ALL
  TO authenticated
  USING (
    dispute_id IN (
      SELECT id FROM disputes WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Law Firms
CREATE TABLE IF NOT EXISTS law_firms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  contact_name text,
  email text,
  phone text,
  address text,
  specialization text[],
  website text,
  is_preferred boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE law_firms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view law firms"
  ON law_firms FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage law firms"
  ON law_firms FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Legal Consultants
CREATE TABLE IF NOT EXISTS legal_consultants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  specialization text,
  hourly_rate numeric(15,2),
  currency text DEFAULT 'XOF',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE legal_consultants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view legal consultants"
  ON legal_consultants FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage legal consultants"
  ON legal_consultants FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Legal Fees
CREATE TABLE IF NOT EXISTS legal_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  consultant_id uuid REFERENCES legal_consultants(id) ON DELETE SET NULL,
  law_firm_id uuid REFERENCES law_firms(id) ON DELETE SET NULL,
  amount numeric(15,2) NOT NULL,
  fee_type text NOT NULL,
  description text,
  currency text DEFAULT 'XOF',
  invoice_date date,
  paid boolean DEFAULT false,
  paid_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE legal_fees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view legal fees"
  ON legal_fees FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage legal fees"
  ON legal_fees FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_contracts_company ON contracts(company_id);
CREATE INDEX IF NOT EXISTS idx_contract_parties_contract ON contract_parties(contract_id);
CREATE INDEX IF NOT EXISTS idx_disputes_company ON disputes(company_id);
CREATE INDEX IF NOT EXISTS idx_dispute_fees_dispute ON dispute_fees(dispute_id);
CREATE INDEX IF NOT EXISTS idx_law_firms_company ON law_firms(company_id);
CREATE INDEX IF NOT EXISTS idx_legal_consultants_company ON legal_consultants(company_id);
CREATE INDEX IF NOT EXISTS idx_legal_fees_company ON legal_fees(company_id);