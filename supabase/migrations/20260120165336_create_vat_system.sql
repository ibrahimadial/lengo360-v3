/*
  # Création du système de gestion de la TVA
  
  1. Nouvelles tables
    - `vat_declarations` - Déclarations de TVA périodiques
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `period_start` (date) - Début de la période
      - `period_end` (date) - Fin de la période
      - `period_label` (text) - Label de la période (ex: "Janvier 2024")
      - `vat_collected` (numeric) - TVA collectée
      - `vat_deductible` (numeric) - TVA déductible
      - `vat_due` (numeric) - TVA à payer (collectée - déductible)
      - `status` (text) - Statut: 'draft', 'submitted', 'paid'
      - `notes` (text) - Observations
      - `declaration_date` (date) - Date de déclaration
      - `payment_date` (date) - Date de paiement
      - `created_by` (uuid, foreign key)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      
    - `vat_rates` - Taux de TVA configurables par entreprise
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `rate_name` (text) - Nom du taux
      - `rate_percentage` (numeric) - Pourcentage
      - `is_default` (boolean) - Taux par défaut
      - `is_active` (boolean) - Actif
      - `created_at` (timestamptz)
      
  2. Sécurité
    - Enable RLS sur toutes les tables
    - Politiques pour les utilisateurs de l'entreprise
*/

-- Table des déclarations de TVA
CREATE TABLE IF NOT EXISTS vat_declarations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  period_label text NOT NULL,
  vat_collected numeric NOT NULL DEFAULT 0 CHECK (vat_collected >= 0),
  vat_deductible numeric NOT NULL DEFAULT 0 CHECK (vat_deductible >= 0),
  vat_due numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'paid')),
  notes text,
  declaration_date date,
  payment_date date,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table des taux de TVA
CREATE TABLE IF NOT EXISTS vat_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  rate_name text NOT NULL,
  rate_percentage numeric NOT NULL CHECK (rate_percentage >= 0 AND rate_percentage <= 100),
  is_default boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_vat_declarations_company ON vat_declarations(company_id);
CREATE INDEX IF NOT EXISTS idx_vat_declarations_period ON vat_declarations(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_vat_declarations_status ON vat_declarations(status);
CREATE INDEX IF NOT EXISTS idx_vat_rates_company ON vat_rates(company_id);

-- Enable RLS
ALTER TABLE vat_declarations ENABLE ROW LEVEL SECURITY;
ALTER TABLE vat_rates ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour vat_declarations
CREATE POLICY "Users can view their company vat declarations"
  ON vat_declarations FOR SELECT
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

CREATE POLICY "Users can create vat declarations for their company"
  ON vat_declarations FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

CREATE POLICY "Users can update their company vat declarations"
  ON vat_declarations FOR UPDATE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  )
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

CREATE POLICY "Users can delete their company vat declarations"
  ON vat_declarations FOR DELETE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politiques RLS pour vat_rates
CREATE POLICY "Users can view their company vat rates"
  ON vat_rates FOR SELECT
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

CREATE POLICY "Users can create vat rates for their company"
  ON vat_rates FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

CREATE POLICY "Users can update their company vat rates"
  ON vat_rates FOR UPDATE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  )
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

CREATE POLICY "Users can delete their company vat rates"
  ON vat_rates FOR DELETE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Triggers pour updated_at
CREATE OR REPLACE FUNCTION update_vat_declarations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_vat_declarations_updated_at
  BEFORE UPDATE ON vat_declarations
  FOR EACH ROW
  EXECUTE FUNCTION update_vat_declarations_updated_at();

-- Trigger pour calculer automatiquement vat_due
CREATE OR REPLACE FUNCTION calculate_vat_due()
RETURNS TRIGGER AS $$
BEGIN
  NEW.vat_due = NEW.vat_collected - NEW.vat_deductible;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER calculate_vat_due_trigger
  BEFORE INSERT OR UPDATE ON vat_declarations
  FOR EACH ROW
  EXECUTE FUNCTION calculate_vat_due();
