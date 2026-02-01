/*
  # Indicateur de bien-être et Insight Board

  1. Nouvelle Table
    - `work_health`
      - `id` (uuid, primary key)
      - `employee_id` (uuid, référence vers profiles)
      - `company_id` (uuid, référence vers companies)
      - `date` (date, date de l'indicateur)
      - `mood` (integer, 1-5 : 1=démotivé, 5=motivé)
      - `comment` (text, commentaire optionnel)
      - `created_at` (timestamptz)
      
  2. Sécurité
    - Enable RLS on `work_health` table
    - Employés peuvent créer et voir leurs propres entrées
    - DG et RH peuvent voir toutes les entrées de leur entreprise
    
  3. Index
    - Index sur (employee_id, date) pour vérifier si déjà rempli aujourd'hui
    - Index sur (company_id, date) pour analyses globales
*/

-- Create work_health table
CREATE TABLE IF NOT EXISTS work_health (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  mood integer NOT NULL CHECK (mood >= 1 AND mood <= 5),
  comment text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_work_health_employee_date ON work_health(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_work_health_company_date ON work_health(company_id, date);

-- Enable RLS
ALTER TABLE work_health ENABLE ROW LEVEL SECURITY;

-- Policy: Employees can insert their own health check
CREATE POLICY "Employees can insert own health check"
  ON work_health
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = employee_id);

-- Policy: Employees can view their own health checks
CREATE POLICY "Employees can view own health checks"
  ON work_health
  FOR SELECT
  TO authenticated
  USING (auth.uid() = employee_id);

-- Policy: DG and RH can view all health checks of their company
CREATE POLICY "DG and RH can view company health checks"
  ON work_health
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('dg', 'rh')
    )
  );