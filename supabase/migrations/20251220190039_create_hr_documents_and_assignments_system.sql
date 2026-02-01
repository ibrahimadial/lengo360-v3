-- =====================================================
-- Système de Gestion des Documents RH et Affectations
-- =====================================================
--
-- Description:
-- Cette migration crée un système complet pour gérer :
-- 1. Les dossiers du personnel et contrats (amélioration de employee_documents)
-- 2. Les affectations des employés
-- 3. Les documents administratifs RH généraux
--
-- Tables créées:
-- - employee_assignments : Historique des affectations
-- - hr_administrative_documents : Documents RH généraux
--
-- Modifications:
-- - Ajout de colonnes à employee_documents
--
-- Sécurité:
-- - RLS activé sur toutes les tables
-- - Accès basé sur company_id
--
-- =====================================================

-- 1. Amélioration de la table employee_documents
ALTER TABLE employee_documents
ADD COLUMN IF NOT EXISTS document_category text DEFAULT 'other',
ADD COLUMN IF NOT EXISTS expiry_date date,
ADD COLUMN IF NOT EXISTS version text DEFAULT '1.0',
ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS notes text,
ADD COLUMN IF NOT EXISTS uploaded_by uuid REFERENCES profiles(id),
ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 2. Création de la table employee_assignments
CREATE TABLE IF NOT EXISTS employee_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  assignment_type text NOT NULL CHECK (assignment_type IN ('position', 'department', 'project', 'team', 'temporary')),
  from_value text,
  to_value text NOT NULL,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  reason text,
  notes text,
  assigned_by uuid REFERENCES profiles(id),
  status text DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_employee_assignments_employee ON employee_assignments(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_assignments_company ON employee_assignments(company_id);
CREATE INDEX IF NOT EXISTS idx_employee_assignments_status ON employee_assignments(status);

-- 3. Création de la table hr_administrative_documents
CREATE TABLE IF NOT EXISTS hr_administrative_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  document_category text NOT NULL CHECK (document_category IN ('regulation', 'procedure', 'template', 'policy', 'legal', 'other')),
  title text NOT NULL,
  description text,
  document_url text NOT NULL,
  file_size integer,
  file_type text,
  version text DEFAULT '1.0',
  effective_date date DEFAULT CURRENT_DATE,
  expiry_date date,
  is_active boolean DEFAULT true,
  uploaded_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_hr_admin_docs_company ON hr_administrative_documents(company_id);
CREATE INDEX IF NOT EXISTS idx_hr_admin_docs_category ON hr_administrative_documents(document_category);
CREATE INDEX IF NOT EXISTS idx_hr_admin_docs_active ON hr_administrative_documents(is_active);

-- 4. Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_employee_documents_updated_at ON employee_documents;
CREATE TRIGGER update_employee_documents_updated_at
  BEFORE UPDATE ON employee_documents
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_employee_assignments_updated_at ON employee_assignments;
CREATE TRIGGER update_employee_assignments_updated_at
  BEFORE UPDATE ON employee_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_hr_admin_docs_updated_at ON hr_administrative_documents;
CREATE TRIGGER update_hr_admin_docs_updated_at
  BEFORE UPDATE ON hr_administrative_documents
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 5. Activation de RLS
ALTER TABLE employee_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE hr_administrative_documents ENABLE ROW LEVEL SECURITY;

-- 6. Politiques RLS pour employee_assignments
CREATE POLICY "Users can view assignments in their company"
  ON employee_assignments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create assignments in their company"
  ON employee_assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update assignments in their company"
  ON employee_assignments FOR UPDATE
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

CREATE POLICY "Users can delete assignments in their company"
  ON employee_assignments FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- 7. Politiques RLS pour hr_administrative_documents
CREATE POLICY "Users can view HR docs in their company"
  ON hr_administrative_documents FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create HR docs in their company"
  ON hr_administrative_documents FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update HR docs in their company"
  ON hr_administrative_documents FOR UPDATE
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

CREATE POLICY "Users can delete HR docs in their company"
  ON hr_administrative_documents FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );