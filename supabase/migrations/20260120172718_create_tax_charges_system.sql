/*
  # Système de gestion des charges fiscales
  
  1. Nouvelle table
    - `tax_charges` - Gestion des charges fiscales
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `tax_type` (text) - Type d'impôt
      - `period` (text) - Période concernée
      - `fiscal_year` (integer) - Année fiscale
      - `due_date` (date) - Date d'échéance
      - `amount` (numeric) - Montant de la charge
      - `paid_amount` (numeric) - Montant payé
      - `reference` (text) - Référence du paiement
      - `status` (text) - Statut (pending, paid, overdue, partial)
      - `payment_date` (date) - Date de paiement
      - `notes` (text) - Notes
      - `created_by` (uuid, foreign key)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      
  2. Sécurité
    - Enable RLS
    - Policies pour les utilisateurs de la même entreprise
*/

-- Créer la table tax_charges
CREATE TABLE IF NOT EXISTS tax_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  tax_type text NOT NULL CHECK (tax_type IN ('is', 'taxe_professionnelle', 'tva', 'irpp', 'taxe_fonciere', 'patente', 'autre')),
  period text NOT NULL,
  fiscal_year integer NOT NULL,
  due_date date NOT NULL,
  amount numeric NOT NULL DEFAULT 0 CHECK (amount >= 0),
  paid_amount numeric NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  reference text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'partial')),
  payment_date date,
  notes text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Créer les index
CREATE INDEX IF NOT EXISTS idx_tax_charges_company ON tax_charges(company_id);
CREATE INDEX IF NOT EXISTS idx_tax_charges_status ON tax_charges(status);
CREATE INDEX IF NOT EXISTS idx_tax_charges_due_date ON tax_charges(due_date);
CREATE INDEX IF NOT EXISTS idx_tax_charges_fiscal_year ON tax_charges(fiscal_year);

-- Enable RLS
ALTER TABLE tax_charges ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view tax charges from their company"
  ON tax_charges FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create tax charges for their company"
  ON tax_charges FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update tax charges from their company"
  ON tax_charges FOR UPDATE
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

CREATE POLICY "Users can delete tax charges from their company"
  ON tax_charges FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Trigger pour updated_at
CREATE TRIGGER update_tax_charges_updated_at
  BEFORE UPDATE ON tax_charges
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
