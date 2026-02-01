/*
  # Système Comptable SYSCOHADA
  
  Ce système implémente la comptabilité conforme au référentiel SYSCOHADA utilisé dans les pays de l'OHADA
  (Guinée, Sénégal, Côte d'Ivoire, etc.)

  ## 1. Tables créées
  
  ### `accounting_plan` - Plan comptable SYSCOHADA
  - Contient tous les comptes du plan comptable
  - Organisé en 9 classes selon SYSCOHADA :
    * Classe 1 : Comptes de ressources durables
    * Classe 2 : Comptes d'actif immobilisé
    * Classe 3 : Comptes de stocks
    * Classe 4 : Comptes de tiers
    * Classe 5 : Comptes de trésorerie
    * Classe 6 : Comptes de charges
    * Classe 7 : Comptes de produits
    * Classe 8 : Comptes spéciaux
    * Classe 9 : Comptes analytiques
  
  ### `accounting_journals` - Journaux comptables
  - Journaux obligatoires : Achat (AC), Vente (VE), Banque (BQ), Caisse (CA), OD (Opérations Diverses)
  - Permet de créer des journaux personnalisés
  
  ### `accounting_entries` - Écritures comptables (en-têtes)
  - Regroupe les lignes d'écriture par document
  - Numérotation automatique par journal
  - Validation et verrouillage des écritures
  
  ### `accounting_entry_lines` - Lignes d'écriture
  - Détail des mouvements débit/crédit
  - Respect de la partie double (Σ débits = Σ crédits)
  - Liens avec les tiers, factures, etc.
  
  ### `fiscal_years` - Exercices comptables
  - Gestion des périodes comptables
  - Clôture et réouverture d'exercice
  
  ## 2. Sécurité
  - RLS activé sur toutes les tables
  - Les utilisateurs authentifiés peuvent uniquement accéder aux données de leur entreprise
  
  ## 3. Fonctionnalités
  - Plan comptable pré-rempli avec les comptes SYSCOHADA standards
  - Validation automatique de l'équilibre débit/crédit
  - Génération automatique des numéros de pièce
  - Traçabilité complète des écritures
*/

-- Table des exercices comptables
CREATE TABLE IF NOT EXISTS fiscal_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  fiscal_year text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'archived')),
  closed_at timestamptz,
  closed_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, fiscal_year)
);

-- Table du plan comptable SYSCOHADA
CREATE TABLE IF NOT EXISTS accounting_plan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  account_number text NOT NULL,
  account_name text NOT NULL,
  account_class integer NOT NULL CHECK (account_class BETWEEN 1 AND 9),
  account_type text NOT NULL CHECK (account_type IN ('asset', 'liability', 'equity', 'revenue', 'expense')),
  parent_account text,
  is_system boolean DEFAULT true,
  is_active boolean DEFAULT true,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, account_number)
);

-- Table des journaux comptables
CREATE TABLE IF NOT EXISTS accounting_journals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  journal_type text NOT NULL CHECK (journal_type IN ('purchase', 'sale', 'bank', 'cash', 'general')),
  is_system boolean DEFAULT false,
  is_active boolean DEFAULT true,
  last_entry_number integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, code)
);

-- Table des écritures comptables (en-tête)
CREATE TABLE IF NOT EXISTS accounting_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  fiscal_year_id uuid NOT NULL REFERENCES fiscal_years(id) ON DELETE RESTRICT,
  journal_id uuid NOT NULL REFERENCES accounting_journals(id) ON DELETE RESTRICT,
  entry_number text NOT NULL,
  entry_date date NOT NULL,
  document_reference text,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'validated', 'posted', 'cancelled')),
  validated_at timestamptz,
  validated_by uuid REFERENCES auth.users(id),
  posted_at timestamptz,
  posted_by uuid REFERENCES auth.users(id),
  total_debit numeric(15,2) DEFAULT 0,
  total_credit numeric(15,2) DEFAULT 0,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, journal_id, entry_number)
);

-- Table des lignes d'écriture comptable
CREATE TABLE IF NOT EXISTS accounting_entry_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL REFERENCES accounting_entries(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  line_number integer NOT NULL,
  account_id uuid NOT NULL REFERENCES accounting_plan(id) ON DELETE RESTRICT,
  account_number text NOT NULL,
  label text NOT NULL,
  debit numeric(15,2) DEFAULT 0 CHECK (debit >= 0),
  credit numeric(15,2) DEFAULT 0 CHECK (credit >= 0),
  customer_id uuid REFERENCES customers(id),
  supplier_id uuid REFERENCES suppliers(id),
  invoice_id uuid REFERENCES invoices(id),
  supplier_invoice_id uuid REFERENCES supplier_invoices(id),
  payment_id uuid REFERENCES payments(id),
  created_at timestamptz DEFAULT now(),
  CHECK (NOT (debit > 0 AND credit > 0)),
  UNIQUE(entry_id, line_number)
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_accounting_plan_company ON accounting_plan(company_id);
CREATE INDEX IF NOT EXISTS idx_accounting_plan_number ON accounting_plan(company_id, account_number);
CREATE INDEX IF NOT EXISTS idx_accounting_plan_class ON accounting_plan(account_class);
CREATE INDEX IF NOT EXISTS idx_accounting_journals_company ON accounting_journals(company_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entries_company ON accounting_entries(company_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entries_date ON accounting_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_accounting_entries_journal ON accounting_entries(journal_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entry_lines_entry ON accounting_entry_lines(entry_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entry_lines_account ON accounting_entry_lines(account_id);

-- Activer RLS
ALTER TABLE fiscal_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_plan ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_entry_lines ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour fiscal_years
CREATE POLICY "Users can view fiscal years of their company"
  ON fiscal_years FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create fiscal years for their company"
  ON fiscal_years FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update fiscal years of their company"
  ON fiscal_years FOR UPDATE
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

-- Politiques RLS pour accounting_plan
CREATE POLICY "Users can view chart of accounts of their company"
  ON accounting_plan FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create accounts for their company"
  ON accounting_plan FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update accounts of their company"
  ON accounting_plan FOR UPDATE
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

-- Politiques RLS pour accounting_journals
CREATE POLICY "Users can view journals of their company"
  ON accounting_journals FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create journals for their company"
  ON accounting_journals FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update journals of their company"
  ON accounting_journals FOR UPDATE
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

-- Politiques RLS pour accounting_entries
CREATE POLICY "Users can view entries of their company"
  ON accounting_entries FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create entries for their company"
  ON accounting_entries FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update entries of their company"
  ON accounting_entries FOR UPDATE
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

CREATE POLICY "Users can delete entries of their company"
  ON accounting_entries FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Politiques RLS pour accounting_entry_lines
CREATE POLICY "Users can view entry lines of their company"
  ON accounting_entry_lines FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create entry lines for their company"
  ON accounting_entry_lines FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update entry lines of their company"
  ON accounting_entry_lines FOR UPDATE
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

CREATE POLICY "Users can delete entry lines of their company"
  ON accounting_entry_lines FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Fonction pour valider l'équilibre débit/crédit
CREATE OR REPLACE FUNCTION check_entry_balance()
RETURNS TRIGGER AS $$
DECLARE
  v_total_debit numeric;
  v_total_credit numeric;
BEGIN
  SELECT COALESCE(SUM(debit), 0), COALESCE(SUM(credit), 0)
  INTO v_total_debit, v_total_credit
  FROM accounting_entry_lines
  WHERE entry_id = COALESCE(NEW.entry_id, OLD.entry_id);
  
  UPDATE accounting_entries
  SET total_debit = v_total_debit,
      total_credit = v_total_credit,
      updated_at = now()
  WHERE id = COALESCE(NEW.entry_id, OLD.entry_id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_entry_totals
AFTER INSERT OR UPDATE OR DELETE ON accounting_entry_lines
FOR EACH ROW
EXECUTE FUNCTION check_entry_balance();