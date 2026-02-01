/*
  # Create Payroll Slips Table

  1. New Tables
    - `payroll_slips`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `employee_id` (uuid, foreign key to employees)
      - `slip_number` (text, unique payroll slip number)
      - `period_month` (integer, 1-12)
      - `period_year` (integer)
      - `company_name` (text)
      - `company_address` (text)
      - `company_rccm` (text)
      - `company_cnss` (text)
      - `company_logo_url` (text, nullable)
      - `employee_code` (text)
      - `employee_name` (text)
      - `position` (text)
      - `contract_type` (text: CDI, CDD, Stage, Freelance)
      - `base_hours` (numeric, default 173.33)
      - `gross_salary` (numeric)
      - `bonuses` (numeric, default 0)
      - `overtime_pay` (numeric, default 0)
      - `cnss_employee` (numeric, calculated 5%)
      - `irpp` (numeric, calculated)
      - `irpp_rate` (numeric, default 10)
      - `other_deductions` (numeric, default 0)
      - `other_deductions_label` (text, nullable)
      - `net_salary` (numeric, calculated)
      - `cnss_employer` (numeric, calculated 18%)
      - `total_employer_cost` (numeric, calculated)
      - `payment_method` (text)
      - `observations` (text, nullable)
      - `status` (text: draft, validated, paid)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `payroll_slips` table
    - Add policies for authenticated users to manage their company's payroll slips
*/

CREATE TABLE IF NOT EXISTS payroll_slips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  slip_number text UNIQUE NOT NULL,
  period_month integer NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  period_year integer NOT NULL,
  
  -- Company info
  company_name text NOT NULL,
  company_address text,
  company_rccm text,
  company_cnss text,
  company_logo_url text,
  
  -- Employee info
  employee_code text NOT NULL,
  employee_name text NOT NULL,
  position text NOT NULL,
  contract_type text NOT NULL DEFAULT 'CDI',
  base_hours numeric DEFAULT 173.33,
  
  -- Remuneration
  gross_salary numeric NOT NULL DEFAULT 0,
  bonuses numeric DEFAULT 0,
  overtime_pay numeric DEFAULT 0,
  
  -- Deductions
  cnss_employee numeric NOT NULL DEFAULT 0,
  irpp numeric NOT NULL DEFAULT 0,
  irpp_rate numeric DEFAULT 10,
  other_deductions numeric DEFAULT 0,
  other_deductions_label text,
  
  -- Net salary
  net_salary numeric NOT NULL DEFAULT 0,
  
  -- Employer charges
  cnss_employer numeric NOT NULL DEFAULT 0,
  total_employer_cost numeric NOT NULL DEFAULT 0,
  
  -- Payment info
  payment_method text,
  observations text,
  
  status text DEFAULT 'draft',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE payroll_slips ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own company payroll slips"
  ON payroll_slips FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create own company payroll slips"
  ON payroll_slips FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company payroll slips"
  ON payroll_slips FOR UPDATE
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

CREATE POLICY "Users can delete own company payroll slips"
  ON payroll_slips FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_payroll_slips_company ON payroll_slips(company_id);
CREATE INDEX IF NOT EXISTS idx_payroll_slips_employee ON payroll_slips(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_slips_period ON payroll_slips(period_year, period_month);