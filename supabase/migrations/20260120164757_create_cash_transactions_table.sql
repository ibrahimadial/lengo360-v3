/*
  # Création de la table des transactions de caisse
  
  1. Nouvelle table
    - `cash_transactions` - Gestion de la caisse interne
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `transaction_date` (date) - Date de la transaction
      - `reference` (text) - Numéro de référence
      - `description` (text) - Description de l'opération
      - `transaction_type` (text) - Type: 'in' (entrée) ou 'out' (sortie)
      - `amount` (numeric) - Montant de la transaction
      - `category` (text) - Catégorie de l'opération
      - `created_by` (uuid, foreign key) - Utilisateur créateur
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      
  2. Sécurité
    - Enable RLS
    - Politiques pour les utilisateurs de l'entreprise
*/

-- Créer la table
CREATE TABLE IF NOT EXISTS cash_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  reference text NOT NULL,
  description text NOT NULL,
  transaction_type text NOT NULL CHECK (transaction_type IN ('in', 'out')),
  amount numeric NOT NULL CHECK (amount >= 0),
  category text NOT NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Créer les index
CREATE INDEX IF NOT EXISTS idx_cash_transactions_company ON cash_transactions(company_id);
CREATE INDEX IF NOT EXISTS idx_cash_transactions_date ON cash_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_cash_transactions_type ON cash_transactions(transaction_type);

-- Enable RLS
ALTER TABLE cash_transactions ENABLE ROW LEVEL SECURITY;

-- Politique de lecture
CREATE POLICY "Users can view their company cash transactions"
  ON cash_transactions FOR SELECT
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique d'insertion
CREATE POLICY "Users can create cash transactions for their company"
  ON cash_transactions FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique de mise à jour
CREATE POLICY "Users can update their company cash transactions"
  ON cash_transactions FOR UPDATE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  )
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique de suppression
CREATE POLICY "Users can delete their company cash transactions"
  ON cash_transactions FOR DELETE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_cash_transactions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_cash_transactions_updated_at
  BEFORE UPDATE ON cash_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_cash_transactions_updated_at();
