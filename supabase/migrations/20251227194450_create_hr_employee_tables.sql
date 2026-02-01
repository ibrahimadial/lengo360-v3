/*
  # Create HR and Employee Tables

  1. New Tables
    - `employee_documents`
      - Documents attached to employees
      - `id` (uuid, primary key)
      - `employee_id` (uuid, references employees)
      - `document_type` (text)
      - `file_url` (text)
      
    - `employee_assignments`
      - Employee task/project assignments
      - `id` (uuid, primary key)
      - `employee_id` (uuid, references employees)
      - `assignment_type` (text)
      - `reference_id` (uuid)
      
    - `hr_administrative_documents`
      - General HR documents
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `file_url` (text)
      
    - `job_postings`
      - Job openings
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `description` (text)
      
    - `job_applications`
      - Applications to job postings
      - `id` (uuid, primary key)
      - `job_posting_id` (uuid, references job_postings)
      - `applicant_name` (text)
      - `applicant_email` (text)
      
    - `payroll_records`
      - Detailed payroll records
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `employee_id` (uuid, references employees)
      - `period` (text)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for company access
*/

-- Employee Documents
CREATE TABLE IF NOT EXISTS employee_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  title text NOT NULL,
  file_url text NOT NULL,
  file_size integer,
  mime_type text,
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE employee_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company HR can view employee documents"
  ON employee_documents FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company HR can manage employee documents"
  ON employee_documents FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Employee Assignments
CREATE TABLE IF NOT EXISTS employee_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  assignment_type text NOT NULL,
  reference_id uuid,
  title text NOT NULL,
  description text,
  status text DEFAULT 'active',
  start_date date,
  end_date date,
  assigned_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE employee_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view assignments"
  ON employee_assignments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company managers can manage assignments"
  ON employee_assignments FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- HR Administrative Documents
CREATE TABLE IF NOT EXISTS hr_administrative_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  document_type text NOT NULL,
  file_url text NOT NULL,
  file_size integer,
  description text,
  is_template boolean DEFAULT false,
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE hr_administrative_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view HR documents"
  ON hr_administrative_documents FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company HR can manage HR documents"
  ON hr_administrative_documents FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Job Postings
CREATE TABLE IF NOT EXISTS job_postings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  requirements text,
  location text,
  employment_type text DEFAULT 'full-time',
  salary_range text,
  status text DEFAULT 'open',
  posted_by uuid REFERENCES auth.users(id),
  posted_at timestamptz DEFAULT now(),
  closes_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE job_postings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view open job postings"
  ON job_postings FOR SELECT
  USING (status = 'open');

CREATE POLICY "Company HR can manage job postings"
  ON job_postings FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Job Applications
CREATE TABLE IF NOT EXISTS job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_posting_id uuid REFERENCES job_postings(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  applicant_name text NOT NULL,
  applicant_email text NOT NULL,
  applicant_phone text,
  resume_url text,
  cover_letter text,
  status text DEFAULT 'pending',
  notes text,
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company HR can view applications"
  ON job_applications FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company HR can manage applications"
  ON job_applications FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Payroll Records
CREATE TABLE IF NOT EXISTS payroll_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  gross_salary numeric(15,2) NOT NULL DEFAULT 0,
  net_salary numeric(15,2) NOT NULL DEFAULT 0,
  deductions numeric(15,2) DEFAULT 0,
  bonuses numeric(15,2) DEFAULT 0,
  overtime_hours numeric(10,2) DEFAULT 0,
  overtime_pay numeric(15,2) DEFAULT 0,
  tax_amount numeric(15,2) DEFAULT 0,
  social_security numeric(15,2) DEFAULT 0,
  status text DEFAULT 'draft',
  paid_at timestamptz,
  processed_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payroll_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company HR can view payroll records"
  ON payroll_records FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company HR can manage payroll records"
  ON payroll_records FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_employee_documents_employee ON employee_documents(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_assignments_employee ON employee_assignments(employee_id);
CREATE INDEX IF NOT EXISTS idx_hr_admin_docs_company ON hr_administrative_documents(company_id);
CREATE INDEX IF NOT EXISTS idx_job_postings_company ON job_postings(company_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_posting ON job_applications(job_posting_id);
CREATE INDEX IF NOT EXISTS idx_payroll_records_employee ON payroll_records(employee_id);