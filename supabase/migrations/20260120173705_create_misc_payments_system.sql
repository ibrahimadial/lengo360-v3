/*
  # Système de gestion des paiements divers
  
  1. Nouvelle table
    - `misc_payments` - Gestion des paiements et décaissements divers
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `payment_date` (date) - Date du paiement
      - `beneficiary` (text) - Bénéficiaire du paiement
      - `category` (text) - Catégorie (honoraires, loyer, assurance, etc.)
      - `amount` (numeric) - Montant du paiement
      - `payment_method` (text) - Mode de paiement (cash, bank, check, transfer, mobile_money)
      - `bank_id` (uuid, foreign key) - Banque utilisée (si applicable)
      - `reference` (text) - Référence du paiement
      - `description` (text) - Description du paiement
      - `receipt_url` (text) - URL du reçu
      - `status` (text) - Statut (pending, completed, cancelled)
      - `created_by` (uuid, foreign key)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      
  2. Sécurité
    - Enable RLS
    - Policies pour les utilisateurs de la même entreprise
*/

-- Créer la table misc_payments
CREATE TABLE IF NOT EXISTS misc_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  beneficiary text NOT NULL,
  category text NOT NULL CHECK (category IN ('honoraires', 'loyer', 'assurance', 'abonnement', 'fournitures', 'entretien', 'communication', 'deplacement', 'formation', 'autre')),
  amount numeric NOT NULL DEFAULT 0 CHECK (amount >= 0),
  payment_method text NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'bank', 'check', 'transfer', 'mobile_money')),
  bank_id uuid REFERENCES banks(id),
  reference text,
  description text NOT NULL,
  receipt_url text,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'cancelled')),
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Créer les index
CREATE INDEX IF NOT EXISTS idx_misc_payments_company ON misc_payments(company_id);
CREATE INDEX IF NOT EXISTS idx_misc_payments_date ON misc_payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_misc_payments_category ON misc_payments(category);
CREATE INDEX IF NOT EXISTS idx_misc_payments_status ON misc_payments(status);
CREATE INDEX IF NOT EXISTS idx_misc_payments_bank ON misc_payments(bank_id);

-- Enable RLS
ALTER TABLE misc_payments ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view misc payments from their company"
  ON misc_payments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create misc payments for their company"
  ON misc_payments FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update misc payments from their company"
  ON misc_payments FOR UPDATE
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

CREATE POLICY "Users can delete misc payments from their company"
  ON misc_payments FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Trigger pour updated_at
CREATE TRIGGER update_misc_payments_updated_at
  BEFORE UPDATE ON misc_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
