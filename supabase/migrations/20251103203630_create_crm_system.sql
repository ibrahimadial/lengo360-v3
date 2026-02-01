/*
  # Create CRM System Tables

  1. New Tables
    - `crm_contacts`
      - Contact information with company association
      - Tags, importance level, lifecycle stage
      - Social media links
    
    - `crm_interactions`
      - Track all interactions (calls, emails, meetings, notes)
      - Link to contacts and opportunities
      - Duration and outcome tracking
    
    - `crm_opportunities`
      - Sales pipeline management
      - Stage tracking, probability, expected close date
      - Revenue forecasting
    
    - `crm_tasks`
      - Task management linked to contacts/opportunities
      - Priority, due dates, assignments
      - Status tracking
    
    - `crm_documents`
      - Document storage with metadata
      - Link to contacts, opportunities, tasks
      - Version control support
    
    - `crm_tags`
      - Reusable tags for categorization
      - Used across contacts, opportunities, documents
    
    - `crm_activities`
      - Activity log for audit trail
      - Track all changes and events

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users with company access
*/

-- CRM Tags
CREATE TABLE IF NOT EXISTS crm_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  color text DEFAULT '#3B82F6',
  category text DEFAULT 'general',
  created_at timestamptz DEFAULT now(),
  UNIQUE(company_id, name)
);

ALTER TABLE crm_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company tags"
  ON crm_tags FOR ALL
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

-- CRM Contacts
CREATE TABLE IF NOT EXISTS crm_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text,
  phone text,
  mobile text,
  title text,
  organization text,
  department text,
  address text,
  city text,
  country text,
  website text,
  linkedin_url text,
  twitter_url text,
  facebook_url text,
  notes text,
  importance text DEFAULT 'normal' CHECK (importance IN ('low', 'normal', 'high', 'critical')),
  lifecycle_stage text DEFAULT 'lead' CHECK (lifecycle_stage IN ('lead', 'prospect', 'customer', 'partner', 'inactive')),
  tags text[] DEFAULT '{}',
  custom_fields jsonb DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE crm_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company contacts"
  ON crm_contacts FOR ALL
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

-- CRM Opportunities
CREATE TABLE IF NOT EXISTS crm_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  contact_id uuid REFERENCES crm_contacts(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  value numeric(12, 2) DEFAULT 0,
  currency text DEFAULT 'GNF',
  stage text DEFAULT 'prospecting' CHECK (stage IN ('prospecting', 'qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost')),
  probability integer DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  expected_close_date date,
  actual_close_date date,
  source text,
  assigned_to uuid REFERENCES auth.users(id),
  tags text[] DEFAULT '{}',
  custom_fields jsonb DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE crm_opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company opportunities"
  ON crm_opportunities FOR ALL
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

-- CRM Interactions
CREATE TABLE IF NOT EXISTS crm_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  contact_id uuid REFERENCES crm_contacts(id) ON DELETE CASCADE NOT NULL,
  opportunity_id uuid REFERENCES crm_opportunities(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('call', 'email', 'meeting', 'note', 'task', 'demo', 'other')),
  subject text NOT NULL,
  description text,
  outcome text,
  duration_minutes integer,
  scheduled_at timestamptz,
  completed_at timestamptz,
  status text DEFAULT 'completed' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE crm_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company interactions"
  ON crm_interactions FOR ALL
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

-- CRM Tasks
CREATE TABLE IF NOT EXISTS crm_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  contact_id uuid REFERENCES crm_contacts(id) ON DELETE SET NULL,
  opportunity_id uuid REFERENCES crm_opportunities(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed', 'cancelled')),
  due_date timestamptz,
  assigned_to uuid REFERENCES auth.users(id),
  tags text[] DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE crm_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company tasks"
  ON crm_tasks FOR ALL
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

-- CRM Documents
CREATE TABLE IF NOT EXISTS crm_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  contact_id uuid REFERENCES crm_contacts(id) ON DELETE SET NULL,
  opportunity_id uuid REFERENCES crm_opportunities(id) ON DELETE SET NULL,
  task_id uuid REFERENCES crm_tasks(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  file_url text,
  file_size integer,
  file_type text,
  version integer DEFAULT 1,
  tags text[] DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE crm_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage company documents"
  ON crm_documents FOR ALL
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

-- CRM Activities (Audit Log)
CREATE TABLE IF NOT EXISTS crm_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  action text NOT NULL,
  description text,
  metadata jsonb DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE crm_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view company activities"
  ON crm_activities FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create company activities"
  ON crm_activities FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_crm_contacts_company ON crm_contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_email ON crm_contacts(email);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_lifecycle ON crm_contacts(lifecycle_stage);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_company ON crm_opportunities(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_stage ON crm_opportunities(stage);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_contact ON crm_opportunities(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_interactions_company ON crm_interactions(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_interactions_contact ON crm_interactions(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_tasks_company ON crm_tasks(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_tasks_assigned ON crm_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_crm_tasks_due_date ON crm_tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_crm_documents_company ON crm_documents(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_activities_company ON crm_activities(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_activities_entity ON crm_activities(entity_type, entity_id);
