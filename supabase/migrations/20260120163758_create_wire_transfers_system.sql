/*
  # Système de virements bancaires sortants

  1. Nouvelle table
    - `wire_transfers` : pour les virements sortants vers des tiers
      - `id` (uuid, clé primaire)
      - `company_id` (uuid, référence companies)
      - `beneficiary_name` (text, nom du bénéficiaire)
      - `beneficiary_bank` (text, nom de la banque)
      - `beneficiary_account` (text, numéro de compte)
      - `from_bank_id` (uuid, référence banks - banque émettrice)
      - `amount` (numeric, montant du virement)
      - `currency` (text, devise)
      - `transfer_date` (date, date du virement)
      - `reference_number` (text, référence du virement)
      - `description` (text, motif du virement)
      - `status` (text, statut : pending, completed, cancelled)
      - `accounting_entry_id` (uuid, référence accounting_entries)
      - `created_by` (uuid, référence profiles)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Sécurité
    - Activer RLS
    - Politiques pour lecture/écriture par entreprise
*/

-- Créer la table des virements sortants
CREATE TABLE IF NOT EXISTS wire_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  beneficiary_name text NOT NULL,
  beneficiary_bank text NOT NULL,
  beneficiary_account text NOT NULL,
  from_bank_id uuid NOT NULL REFERENCES banks(id) ON DELETE RESTRICT,
  amount numeric(15,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'GNF',
  transfer_date date NOT NULL DEFAULT CURRENT_DATE,
  reference_number text,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
  accounting_entry_id uuid REFERENCES accounting_entries(id) ON DELETE SET NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour les recherches
CREATE INDEX IF NOT EXISTS idx_wire_transfers_company ON wire_transfers(company_id);
CREATE INDEX IF NOT EXISTS idx_wire_transfers_bank ON wire_transfers(from_bank_id);
CREATE INDEX IF NOT EXISTS idx_wire_transfers_date ON wire_transfers(transfer_date);
CREATE INDEX IF NOT EXISTS idx_wire_transfers_status ON wire_transfers(status);

-- Activer RLS
ALTER TABLE wire_transfers ENABLE ROW LEVEL SECURITY;

-- Politique de lecture
CREATE POLICY "Users can view their company wire transfers"
  ON wire_transfers FOR SELECT
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Politique d'insertion
CREATE POLICY "Users can create wire transfers for their company"
  ON wire_transfers FOR INSERT
  TO authenticated
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Politique de mise à jour
CREATE POLICY "Users can update their company wire transfers"
  ON wire_transfers FOR UPDATE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Politique de suppression
CREATE POLICY "Users can delete their company wire transfers"
  ON wire_transfers FOR DELETE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_wire_transfers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER wire_transfers_updated_at
  BEFORE UPDATE ON wire_transfers
  FOR EACH ROW
  EXECUTE FUNCTION update_wire_transfers_updated_at();

-- Fonction pour créer les écritures comptables automatiquement
CREATE OR REPLACE FUNCTION create_wire_transfer_accounting_entry()
RETURNS TRIGGER AS $$
DECLARE
  v_bank_account_code text;
  v_bank_account_name text;
  v_journal_id uuid;
  v_entry_id uuid;
BEGIN
  -- Récupérer le compte comptable de la banque émettrice
  SELECT accounting_code, bank_name
  INTO v_bank_account_code, v_bank_account_name
  FROM banks
  WHERE id = NEW.from_bank_id;

  -- Si pas de code comptable, on ne crée pas d'écriture
  IF v_bank_account_code IS NULL THEN
    RETURN NEW;
  END IF;

  -- Récupérer le journal de banque
  SELECT id INTO v_journal_id
  FROM accounting_journals
  WHERE company_id = NEW.company_id
    AND code = 'BQ'
  LIMIT 1;

  -- Si pas de journal, on ne crée pas d'écriture
  IF v_journal_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Créer l'écriture comptable
  INSERT INTO accounting_entries (company_id, journal_id, entry_date, reference, description, created_by)
  VALUES (
    NEW.company_id,
    v_journal_id,
    NEW.transfer_date,
    COALESCE(NEW.reference_number, 'VIR-' || NEW.id),
    'Virement: ' || NEW.description,
    NEW.created_by
  )
  RETURNING id INTO v_entry_id;

  -- Créer la ligne de crédit (sortie de la banque)
  INSERT INTO accounting_entry_lines (entry_id, account_number, account_name, debit, credit, description)
  VALUES (
    v_entry_id,
    v_bank_account_code,
    v_bank_account_name,
    0,
    NEW.amount,
    'Virement vers ' || NEW.beneficiary_name
  );

  -- Créer la ligne de débit (compte de contrepartie - à définir selon la nature du virement)
  -- Par défaut on utilise le compte 471 (Débiteurs divers)
  INSERT INTO accounting_entry_lines (entry_id, account_number, account_name, debit, credit, description)
  VALUES (
    v_entry_id,
    '471',
    'Débiteurs divers',
    NEW.amount,
    0,
    'Virement vers ' || NEW.beneficiary_name
  );

  -- Mettre à jour le virement avec l'ID de l'écriture comptable
  UPDATE wire_transfers
  SET accounting_entry_id = v_entry_id
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour créer les écritures comptables automatiquement
CREATE TRIGGER wire_transfer_create_accounting
  AFTER INSERT ON wire_transfers
  FOR EACH ROW
  WHEN (NEW.status = 'completed')
  EXECUTE FUNCTION create_wire_transfer_accounting_entry();
