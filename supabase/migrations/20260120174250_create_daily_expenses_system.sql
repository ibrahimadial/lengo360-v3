/*
  # Système de gestion des dépenses quotidiennes
  
  1. Nouvelle table
    - `daily_expenses` - Suivi des dépenses quotidiennes
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `expense_date` (date) - Date de la dépense
      - `category` (text) - Catégorie de dépense
      - `description` (text) - Description de la dépense
      - `amount` (numeric) - Montant de la dépense
      - `payment_method` (text) - Mode de paiement
      - `employee_id` (uuid, foreign key) - Employé ayant effectué la dépense
      - `receipt_url` (text) - URL du reçu/justificatif
      - `notes` (text) - Notes supplémentaires
      - `status` (text) - Statut (pending, approved, rejected)
      - `approved_by` (uuid, foreign key) - Approuvé par
      - `approved_at` (timestamptz) - Date d'approbation
      - `created_by` (uuid, foreign key)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      
  2. Sécurité
    - Enable RLS
    - Policies pour les utilisateurs de la même entreprise
*/

-- Créer la table daily_expenses
CREATE TABLE IF NOT EXISTS daily_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  category text NOT NULL CHECK (category IN ('fournitures', 'transport', 'repas', 'maintenance', 'communication', 'carburant', 'parking', 'peage', 'hebergement', 'autre')),
  description text NOT NULL,
  amount numeric NOT NULL DEFAULT 0 CHECK (amount >= 0),
  payment_method text NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'bank', 'mobile_money', 'card', 'check')),
  employee_id uuid REFERENCES employees(id),
  receipt_url text,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by uuid REFERENCES profiles(id),
  approved_at timestamptz,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Créer les index
CREATE INDEX IF NOT EXISTS idx_daily_expenses_company ON daily_expenses(company_id);
CREATE INDEX IF NOT EXISTS idx_daily_expenses_date ON daily_expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_daily_expenses_category ON daily_expenses(category);
CREATE INDEX IF NOT EXISTS idx_daily_expenses_status ON daily_expenses(status);
CREATE INDEX IF NOT EXISTS idx_daily_expenses_employee ON daily_expenses(employee_id);
CREATE INDEX IF NOT EXISTS idx_daily_expenses_created_by ON daily_expenses(created_by);

-- Enable RLS
ALTER TABLE daily_expenses ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view daily expenses from their company"
  ON daily_expenses FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create daily expenses for their company"
  ON daily_expenses FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update daily expenses from their company"
  ON daily_expenses FOR UPDATE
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

CREATE POLICY "Users can delete daily expenses from their company"
  ON daily_expenses FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Trigger pour updated_at
CREATE TRIGGER update_daily_expenses_updated_at
  BEFORE UPDATE ON daily_expenses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
