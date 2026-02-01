/*
  # Enhance Workplace with Documents and Visibility

  ## Changes
  
  1. Add visibility and departments support to posts
    - `visibility` (text) - 'company', 'department', 'project'
    - `department_id` (uuid) - Reference to specific department
    - `project_id` (uuid) - Reference to specific project
  
  2. Create workplace_documents table
    - `id` (uuid, primary key)
    - `company_id` (uuid, foreign key to companies)
    - `uploaded_by` (uuid, foreign key to profiles)
    - `file_name` (text)
    - `file_url` (text)
    - `file_type` (text)
    - `file_size` (bigint)
    - `description` (text)
    - `folder` (text)
    - `created_at` (timestamptz)
  
  3. Create workplace_departments table
    - `id` (uuid, primary key)
    - `company_id` (uuid, foreign key to companies)
    - `name` (text)
    - `description` (text)
    - `created_at` (timestamptz)
  
  4. Create workplace_department_members table
    - `id` (uuid, primary key)
    - `department_id` (uuid, foreign key to workplace_departments)
    - `user_id` (uuid, foreign key to profiles)
    - `joined_at` (timestamptz)
  
  ## Security
  - Enable RLS on all new tables
  - Users can view documents in their company
  - Users can upload and manage their own documents
*/

-- Add visibility and targeting fields to workplace_posts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workplace_posts' AND column_name = 'visibility'
  ) THEN
    ALTER TABLE workplace_posts ADD COLUMN visibility text DEFAULT 'company' CHECK (visibility IN ('company', 'department', 'project'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workplace_posts' AND column_name = 'department_id'
  ) THEN
    ALTER TABLE workplace_posts ADD COLUMN department_id uuid;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workplace_posts' AND column_name = 'project_id'
  ) THEN
    ALTER TABLE workplace_posts ADD COLUMN project_id uuid REFERENCES projects(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create workplace_departments table
CREATE TABLE IF NOT EXISTS workplace_departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view departments in their company"
  ON workplace_departments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admins can create departments"
  ON workplace_departments FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create workplace_department_members table
CREATE TABLE IF NOT EXISTS workplace_department_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid REFERENCES workplace_departments(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(department_id, user_id)
);

ALTER TABLE workplace_department_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view department members"
  ON workplace_department_members FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can join departments"
  ON workplace_department_members FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Add foreign key for department_id in workplace_posts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'workplace_posts_department_id_fkey'
  ) THEN
    ALTER TABLE workplace_posts ADD CONSTRAINT workplace_posts_department_id_fkey
      FOREIGN KEY (department_id) REFERENCES workplace_departments(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create workplace_documents table
CREATE TABLE IF NOT EXISTS workplace_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  uploaded_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  file_size bigint,
  description text DEFAULT '',
  folder text DEFAULT 'general',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view documents in their company"
  ON workplace_documents FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can upload documents"
  ON workplace_documents FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    ) AND uploaded_by = auth.uid()
  );

CREATE POLICY "Users can delete their own documents"
  ON workplace_documents FOR DELETE
  TO authenticated
  USING (uploaded_by = auth.uid());

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_workplace_posts_visibility ON workplace_posts(visibility);
CREATE INDEX IF NOT EXISTS idx_workplace_posts_department ON workplace_posts(department_id);
CREATE INDEX IF NOT EXISTS idx_workplace_posts_project ON workplace_posts(project_id);
CREATE INDEX IF NOT EXISTS idx_workplace_documents_company ON workplace_documents(company_id);
CREATE INDEX IF NOT EXISTS idx_workplace_documents_folder ON workplace_documents(folder);
CREATE INDEX IF NOT EXISTS idx_workplace_departments_company ON workplace_departments(company_id);
