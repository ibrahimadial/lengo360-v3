/*
  # Système de demande de pause

  1. Nouvelle table
    - `break_requests` : Demandes de pause des employés
      - `id` (uuid, PK)
      - `company_id` (uuid, FK → companies)
      - `employee_id` (uuid, FK → employees)
      - `requested_by` (uuid, FK → profiles)
      - `manager_id` (uuid, FK → employees) - Le responsable qui doit approuver
      - `break_type` (text) - Type de pause (déplacement, visite client, etc.)
      - `reason` (text) - Raison détaillée
      - `start_time` (timestamptz) - Début de la pause
      - `end_time` (timestamptz) - Fin de la pause
      - `duration_minutes` (integer) - Durée en minutes
      - `status` (text) - pending, approved, rejected
      - `manager_response` (text) - Commentaire du manager
      - `reviewed_at` (timestamptz) - Date d'examen
      - `reviewed_by` (uuid, FK → profiles) - Qui a examiné
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Sécurité
    - RLS activé
    - Les employés peuvent créer et voir leurs propres demandes
    - Les managers peuvent voir et gérer les demandes de leur équipe
    - Les admins peuvent tout voir et gérer
*/

-- Créer la table des demandes de pause
CREATE TABLE IF NOT EXISTS break_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  manager_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  break_type text NOT NULL,
  reason text,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  duration_minutes integer GENERATED ALWAYS AS (
    EXTRACT(EPOCH FROM (end_time - start_time)) / 60
  ) STORED,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  manager_response text,
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_break_requests_company ON break_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_break_requests_employee ON break_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_break_requests_requested_by ON break_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_break_requests_manager ON break_requests(manager_id);
CREATE INDEX IF NOT EXISTS idx_break_requests_status ON break_requests(status);
CREATE INDEX IF NOT EXISTS idx_break_requests_start_time ON break_requests(start_time);

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_break_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER break_requests_updated_at
  BEFORE UPDATE ON break_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_break_requests_updated_at();

-- RLS Policies
ALTER TABLE break_requests ENABLE ROW LEVEL SECURITY;

-- Les employés peuvent voir leurs propres demandes
CREATE POLICY "Employees can view own break requests"
  ON break_requests
  FOR SELECT
  TO authenticated
  USING (
    requested_by = auth.uid()
  );

-- Les employés peuvent créer leurs propres demandes
CREATE POLICY "Employees can create break requests"
  ON break_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    requested_by = auth.uid() AND
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Les managers peuvent voir les demandes de leur équipe
CREATE POLICY "Managers can view team break requests"
  ON break_requests
  FOR SELECT
  TO authenticated
  USING (
    manager_id IN (
      SELECT id FROM employees WHERE user_id = auth.uid()
    )
  );

-- Les managers peuvent mettre à jour les demandes de leur équipe
CREATE POLICY "Managers can update team break requests"
  ON break_requests
  FOR UPDATE
  TO authenticated
  USING (
    manager_id IN (
      SELECT id FROM employees WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    manager_id IN (
      SELECT id FROM employees WHERE user_id = auth.uid()
    )
  );

-- Les admins/super admins peuvent tout voir
CREATE POLICY "Admins can view all break requests"
  ON break_requests
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    ) AND (
      EXISTS (
        SELECT 1 FROM profiles p
        JOIN roles r ON p.role_id = r.id
        WHERE p.id = auth.uid()
        AND r.name IN ('Admin', 'Super Admin')
      )
    )
  );

-- Les admins peuvent tout gérer
CREATE POLICY "Admins can manage all break requests"
  ON break_requests
  FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    ) AND (
      EXISTS (
        SELECT 1 FROM profiles p
        JOIN roles r ON p.role_id = r.id
        WHERE p.id = auth.uid()
        AND r.name IN ('Admin', 'Super Admin')
      )
    )
  );

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE break_requests;