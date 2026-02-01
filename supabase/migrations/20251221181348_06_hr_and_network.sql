/*
  # HR Management and Professional Network

  1. New Tables
    - `employees` - Employee management
    - `skills` - Skills catalog
    - `employee_skills` - Employee skills mapping
    - `departments` - Departments
    - `roles` - User roles
    - `leave_requests` - Leave requests
    - `expense_reports` - Expense reports
    - `time_entries` - Time tracking
    - `network_connections` - Professional connections
    - `business_opportunities` - Business opportunities
    - `messages` - Messaging system
    
  2. Security
    - Enable RLS on all tables
    - Company-based access control
*/

-- Departments table
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  manager_id uuid REFERENCES auth.users(id),
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, name)
);

ALTER TABLE departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage departments in their company"
  ON departments FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Roles table
CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  permissions jsonb DEFAULT '{}',
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, name)
);

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage roles in their company"
  ON roles FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Employees table
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  employee_number text,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text,
  phone text,
  date_of_birth date,
  hire_date date,
  department_id uuid REFERENCES departments(id),
  position text,
  employment_type text CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'internship')),
  salary numeric(15,2),
  status text DEFAULT 'active' CHECK (status IN ('active', 'on_leave', 'terminated', 'retired')),
  address text,
  city text,
  country text,
  emergency_contact_name text,
  emergency_contact_phone text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage employees in their company"
  ON employees FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Skills table
CREATE TABLE IF NOT EXISTS skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text,
  description text,
  is_global boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view skills"
  ON skills FOR SELECT
  TO authenticated
  USING (is_global = true OR company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can manage skills in their company"
  ON skills FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Employee Skills junction table
CREATE TABLE IF NOT EXISTS employee_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  proficiency_level text CHECK (proficiency_level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  years_of_experience numeric(4,1),
  created_at timestamptz DEFAULT now(),
  UNIQUE(employee_id, skill_id)
);

ALTER TABLE employee_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage employee skills"
  ON employee_skills FOR ALL
  TO authenticated
  USING (
    employee_id IN (
      SELECT id FROM employees WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    employee_id IN (
      SELECT id FROM employees WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- Leave Requests table
CREATE TABLE IF NOT EXISTS leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type text NOT NULL CHECK (leave_type IN ('vacation', 'sick', 'personal', 'maternity', 'paternity', 'unpaid')),
  start_date date NOT NULL,
  end_date date NOT NULL,
  days_count numeric(5,1) NOT NULL,
  reason text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  approved_by uuid REFERENCES auth.users(id),
  approved_at timestamptz,
  rejection_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage leave requests in their company"
  ON leave_requests FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Expense Reports table
CREATE TABLE IF NOT EXISTS expense_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  report_number text,
  title text NOT NULL,
  description text,
  total_amount numeric(15,2) DEFAULT 0,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected', 'paid')),
  submission_date date,
  approval_date date,
  approved_by uuid REFERENCES auth.users(id),
  payment_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE expense_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage expense reports in their company"
  ON expense_reports FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Time Entries table
CREATE TABLE IF NOT EXISTS time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  entry_date date NOT NULL,
  hours numeric(5,2) NOT NULL CHECK (hours > 0),
  description text,
  billable boolean DEFAULT true,
  hourly_rate numeric(10,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage time entries in their company"
  ON time_entries FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Network Connections table
CREATE TABLE IF NOT EXISTS network_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  recipient_company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
  message text,
  connected_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(requester_company_id, recipient_company_id),
  CHECK (requester_company_id != recipient_company_id)
);

ALTER TABLE network_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their company connections"
  ON network_connections FOR ALL
  TO authenticated
  USING (
    requester_company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()) OR
    recipient_company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
  )
  WITH CHECK (
    requester_company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  recipient_company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  subject text,
  content text NOT NULL,
  is_read boolean DEFAULT false,
  read_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    sender_company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()) OR
    recipient_company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Business Opportunities table
CREATE TABLE IF NOT EXISTS business_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  opportunity_type text CHECK (opportunity_type IN ('partnership', 'investment', 'collaboration', 'project')),
  budget_min numeric(15,2),
  budget_max numeric(15,2),
  deadline date,
  status text DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed', 'cancelled')),
  visibility text DEFAULT 'network' CHECK (visibility IN ('private', 'network', 'public')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE business_opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage opportunities in their company"
  ON business_opportunities FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Add triggers
CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON departments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_leave_requests_updated_at BEFORE UPDATE ON leave_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_expense_reports_updated_at BEFORE UPDATE ON expense_reports FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_time_entries_updated_at BEFORE UPDATE ON time_entries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_business_opportunities_updated_at BEFORE UPDATE ON business_opportunities FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();