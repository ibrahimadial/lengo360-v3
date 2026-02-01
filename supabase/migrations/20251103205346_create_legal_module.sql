/*
  # Create Legal Module Tables

  1. New Tables
    - `law_firms`
      - Information about law firms
      - Contact details, specializations
    
    - `legal_consultants`
      - Individual consultants/lawyers
      - Link to law firms, specializations, hourly rates
    
    - `contracts`
      - Contract management
      - Types, parties, amounts, dates
      - Status tracking (draft, active, completed, archived)
    
    - `contract_parties`
      - Parties involved in contracts
      - Link to customers or external entities
    
    - `legal_fees`
      - Legal expense tracking
      - Link to contracts, consultants, law firms
    
    - `disputes`
      - Litigation/dispute management
      - Status, amounts, related parties
      - Link to contracts and legal consultants
    
    - `dispute_fees`
      - Fees related to disputes
      - Court fees, lawyer fees, etc.

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users with company access
*/

-- Law Firms
CREATE TABLE IF NOT EXISTS law_firms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  registration_number text,
  address text,
  city text,
  country text DEFAULT 'Guinée',
  phone text,
  email text,
  website text,
  specializations text[] DEFAULT '{}',
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE law_firms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company law firms"
  ON law_firms FOR ALL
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

-- Legal Consultants
CREATE TABLE IF NOT EXISTS legal_consultants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  law_firm_id uuid REFERENCES law_firms(id) ON DELETE SET NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  title text,
  specialization text,
  bar_number text,
  phone text,
  email text,
  hourly_rate numeric(10, 2) DEFAULT 0,
  currency text DEFAULT 'GNF',
  is_active boolean DEFAULT true,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE legal_consultants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company consultants"
  ON legal_consultants FOR ALL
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

-- Contracts
CREATE TABLE IF NOT EXISTS contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  reference text NOT NULL,
  title text NOT NULL,
  contract_type text NOT NULL CHECK (contract_type IN ('commercial', 'employment', 'service', 'partnership', 'nda', 'lease', 'other')),
  description text,
  amount numeric(15, 2),
  currency text DEFAULT 'GNF',
  start_date date,
  end_date date,
  signing_date date,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'terminated', 'archived')),
  renewal_type text CHECK (renewal_type IN ('none', 'automatic', 'manual')),
  notice_period_days integer,
  law_firm_id uuid REFERENCES law_firms(id) ON DELETE SET NULL,
  consultant_id uuid REFERENCES legal_consultants(id) ON DELETE SET NULL,
  document_url text,
  notes text,
  tags text[] DEFAULT '{}',
  custom_fields jsonb DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company contracts"
  ON contracts FOR ALL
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

-- Contract Parties
CREATE TABLE IF NOT EXISTS contract_parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid REFERENCES contracts(id) ON DELETE CASCADE NOT NULL,
  party_type text NOT NULL CHECK (party_type IN ('client', 'supplier', 'partner', 'employee', 'other')),
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  party_name text NOT NULL,
  contact_person text,
  email text,
  phone text,
  address text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE contract_parties ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage contract parties"
  ON contract_parties FOR ALL
  TO authenticated
  USING (
    contract_id IN (
      SELECT id FROM contracts WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    contract_id IN (
      SELECT id FROM contracts WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Legal Fees
CREATE TABLE IF NOT EXISTS legal_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  contract_id uuid REFERENCES contracts(id) ON DELETE SET NULL,
  law_firm_id uuid REFERENCES law_firms(id) ON DELETE SET NULL,
  consultant_id uuid REFERENCES legal_consultants(id) ON DELETE SET NULL,
  description text NOT NULL,
  fee_type text NOT NULL CHECK (fee_type IN ('consultation', 'contract_drafting', 'review', 'negotiation', 'court_representation', 'other')),
  amount numeric(12, 2) NOT NULL,
  currency text DEFAULT 'GNF',
  hours_worked numeric(6, 2),
  fee_date date NOT NULL,
  payment_status text DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'partially_paid', 'overdue')),
  paid_amount numeric(12, 2) DEFAULT 0,
  payment_date date,
  invoice_number text,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE legal_fees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company legal fees"
  ON legal_fees FOR ALL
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

-- Disputes
CREATE TABLE IF NOT EXISTS disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  reference text NOT NULL,
  title text NOT NULL,
  dispute_type text NOT NULL CHECK (dispute_type IN ('commercial', 'labor', 'contractual', 'intellectual_property', 'other')),
  description text,
  amount_claimed numeric(15, 2),
  amount_awarded numeric(15, 2),
  currency text DEFAULT 'GNF',
  status text DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'settled', 'won', 'lost', 'closed')),
  start_date date NOT NULL,
  hearing_date date,
  resolution_date date,
  court_name text,
  case_number text,
  contract_id uuid REFERENCES contracts(id) ON DELETE SET NULL,
  law_firm_id uuid REFERENCES law_firms(id) ON DELETE SET NULL,
  consultant_id uuid REFERENCES legal_consultants(id) ON DELETE SET NULL,
  opposing_party text,
  opposing_lawyer text,
  document_url text,
  notes text,
  tags text[] DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company disputes"
  ON disputes FOR ALL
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

-- Dispute Fees
CREATE TABLE IF NOT EXISTS dispute_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  dispute_id uuid REFERENCES disputes(id) ON DELETE CASCADE NOT NULL,
  description text NOT NULL,
  fee_type text NOT NULL CHECK (fee_type IN ('court_fees', 'lawyer_fees', 'expert_fees', 'travel', 'other')),
  amount numeric(12, 2) NOT NULL,
  currency text DEFAULT 'GNF',
  fee_date date NOT NULL,
  payment_status text DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'partially_paid')),
  paid_amount numeric(12, 2) DEFAULT 0,
  payment_date date,
  invoice_number text,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE dispute_fees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage dispute fees"
  ON dispute_fees FOR ALL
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

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_law_firms_company ON law_firms(company_id);
CREATE INDEX IF NOT EXISTS idx_legal_consultants_company ON legal_consultants(company_id);
CREATE INDEX IF NOT EXISTS idx_legal_consultants_firm ON legal_consultants(law_firm_id);
CREATE INDEX IF NOT EXISTS idx_contracts_company ON contracts(company_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
CREATE INDEX IF NOT EXISTS idx_contracts_dates ON contracts(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_contract_parties_contract ON contract_parties(contract_id);
CREATE INDEX IF NOT EXISTS idx_legal_fees_company ON legal_fees(company_id);
CREATE INDEX IF NOT EXISTS idx_legal_fees_contract ON legal_fees(contract_id);
CREATE INDEX IF NOT EXISTS idx_disputes_company ON disputes(company_id);
CREATE INDEX IF NOT EXISTS idx_disputes_status ON disputes(status);
CREATE INDEX IF NOT EXISTS idx_dispute_fees_dispute ON dispute_fees(dispute_id);
