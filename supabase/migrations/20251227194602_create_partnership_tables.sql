/*
  # Create Partnership Tables

  1. New Tables
    - `partners`
      - Partner companies
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `partner_name` (text)
      - `partnership_type` (text)
      
    - `partnership_contracts`
      - Contracts with partners
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `partner_id` (uuid, references partners)
      - `title` (text)
      
    - `partnership_activities`
      - Activities with partners
      - `id` (uuid, primary key)
      - `partnership_contract_id` (uuid, references partnership_contracts)
      - `activity_type` (text)
      - `description` (text)
      
    - `partnership_opportunities`
      - Partnership opportunities
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `description` (text)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for company access
*/

-- Partners
CREATE TABLE IF NOT EXISTS partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  partner_name text NOT NULL,
  partnership_type text NOT NULL,
  contact_name text,
  email text,
  phone text,
  address text,
  website text,
  status text DEFAULT 'active',
  start_date date,
  end_date date,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE partners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view partners"
  ON partners FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage partners"
  ON partners FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Partnership Contracts
CREATE TABLE IF NOT EXISTS partnership_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  partner_id uuid REFERENCES partners(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  contract_number text,
  start_date date NOT NULL,
  end_date date,
  value numeric(15,2),
  currency text DEFAULT 'XOF',
  status text DEFAULT 'draft',
  terms text,
  file_url text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE partnership_contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view partnership contracts"
  ON partnership_contracts FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage partnership contracts"
  ON partnership_contracts FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Partnership Activities
CREATE TABLE IF NOT EXISTS partnership_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partnership_contract_id uuid REFERENCES partnership_contracts(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  title text NOT NULL,
  description text,
  scheduled_date timestamptz,
  completed_date timestamptz,
  status text DEFAULT 'planned',
  outcome text,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE partnership_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Partnership activities inherit contract access"
  ON partnership_activities FOR SELECT
  TO authenticated
  USING (
    partnership_contract_id IN (
      SELECT id FROM partnership_contracts WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Company members can manage partnership activities"
  ON partnership_activities FOR ALL
  TO authenticated
  USING (
    partnership_contract_id IN (
      SELECT id FROM partnership_contracts WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Partnership Opportunities
CREATE TABLE IF NOT EXISTS partnership_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  opportunity_type text NOT NULL,
  potential_value numeric(15,2),
  currency text DEFAULT 'XOF',
  status text DEFAULT 'open',
  priority text DEFAULT 'medium',
  deadline date,
  requirements text,
  benefits text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE partnership_opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view partnership opportunities"
  ON partnership_opportunities FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage partnership opportunities"
  ON partnership_opportunities FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_partners_company ON partners(company_id);
CREATE INDEX IF NOT EXISTS idx_partnership_contracts_company ON partnership_contracts(company_id);
CREATE INDEX IF NOT EXISTS idx_partnership_contracts_partner ON partnership_contracts(partner_id);
CREATE INDEX IF NOT EXISTS idx_partnership_activities_contract ON partnership_activities(partnership_contract_id);
CREATE INDEX IF NOT EXISTS idx_partnership_opportunities_company ON partnership_opportunities(company_id);