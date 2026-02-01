/*
  # Système de Comptabilisation Automatique des Paiements

  1. Nouvelles Colonnes
    - `payments.accounting_entry_id` : Lien vers l'écriture comptable générée
    - `company_settings.auto_accounting_enabled` : Active/désactive la comptabilisation auto
    - `company_settings.default_customer_account` : Compte client par défaut (411)
    - `company_settings.default_sales_account` : Compte ventes par défaut (701)
    - `company_settings.default_vat_account` : Compte TVA par défaut (4431)

  2. Nouvelles Tables
    - `payment_method_accounts` : Mapping méthode de paiement → compte de trésorerie

  3. Fonctions
    - `auto_create_payment_accounting_entry()` : Génère automatiquement l'écriture comptable
    - `get_payment_method_account()` : Récupère le compte associé à une méthode de paiement

  4. Triggers
    - Génération automatique de l'écriture après insertion d'un paiement

  5. Sécurité
    - RLS activé sur `payment_method_accounts`
    - Politiques pour lecture/écriture par les utilisateurs de l'entreprise
*/

-- Ajouter la colonne accounting_entry_id dans payments
ALTER TABLE payments
ADD COLUMN IF NOT EXISTS accounting_entry_id uuid REFERENCES accounting_entries(id) ON DELETE SET NULL;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_payments_accounting_entry ON payments(accounting_entry_id);

-- Ajouter les colonnes dans company_settings
ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS auto_accounting_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS default_customer_account text DEFAULT '411000',
ADD COLUMN IF NOT EXISTS default_supplier_account text DEFAULT '401000',
ADD COLUMN IF NOT EXISTS default_sales_account text DEFAULT '701000',
ADD COLUMN IF NOT EXISTS default_vat_account text DEFAULT '443100',
ADD COLUMN IF NOT EXISTS auto_validate_entries boolean DEFAULT false;

-- Table de mapping : Méthode de paiement → Compte de trésorerie
CREATE TABLE IF NOT EXISTS payment_method_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  payment_method text NOT NULL,
  account_code text NOT NULL,
  account_name text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, payment_method)
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_payment_method_accounts_company ON payment_method_accounts(company_id);

-- Activer RLS
ALTER TABLE payment_method_accounts ENABLE ROW LEVEL SECURITY;

-- Politiques RLS
CREATE POLICY "Users can view their company payment method accounts"
  ON payment_method_accounts FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their company payment method accounts"
  ON payment_method_accounts FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company payment method accounts"
  ON payment_method_accounts FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their company payment method accounts"
  ON payment_method_accounts FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Insérer les comptes de trésorerie par défaut (SYSCOHADA)
INSERT INTO payment_method_accounts (company_id, payment_method, account_code, account_name)
SELECT
  c.id,
  method.name,
  method.code,
  method.label
FROM companies c
CROSS JOIN (
  VALUES
    ('Espèces', '571000', 'Caisse principale'),
    ('Virement bancaire', '521000', 'Banque locale'),
    ('Chèque', '521000', 'Banque locale'),
    ('Carte bancaire', '521000', 'Banque locale'),
    ('Mobile Money', '521100', 'Banque - Mobile Money'),
    ('Prélèvement', '521000', 'Banque locale'),
    ('Autre', '521000', 'Banque locale')
) AS method(name, code, label)
ON CONFLICT (company_id, payment_method) DO NOTHING;

-- Fonction pour récupérer le compte de trésorerie selon la méthode de paiement
CREATE OR REPLACE FUNCTION get_payment_method_account(
  p_company_id uuid,
  p_payment_method text
) RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_account_code text;
BEGIN
  SELECT account_code INTO v_account_code
  FROM payment_method_accounts
  WHERE company_id = p_company_id
    AND payment_method = p_payment_method
    AND is_active = true
  LIMIT 1;

  -- Si pas de mapping trouvé, retourner un compte par défaut
  IF v_account_code IS NULL THEN
    IF p_payment_method = 'Espèces' THEN
      RETURN '571000';
    ELSE
      RETURN '521000';
    END IF;
  END IF;

  RETURN v_account_code;
END;
$$;

-- Fonction principale de génération automatique de l'écriture comptable
CREATE OR REPLACE FUNCTION auto_create_payment_accounting_entry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_settings record;
  v_invoice record;
  v_fiscal_year_id uuid;
  v_journal_id uuid;
  v_entry_id uuid;
  v_entry_number text;
  v_treasury_account text;
  v_customer_account text;
  v_customer_name text;
BEGIN
  -- Récupérer les paramètres de l'entreprise
  SELECT * INTO v_settings
  FROM company_settings
  WHERE company_id = NEW.company_id;

  -- Vérifier si la comptabilisation auto est activée
  IF v_settings IS NULL OR v_settings.auto_accounting_enabled = false THEN
    RETURN NEW;
  END IF;

  -- Récupérer les infos de la facture
  SELECT i.*, c.name as customer_name
  INTO v_invoice
  FROM invoices i
  LEFT JOIN customers c ON i.customer_id = c.id
  WHERE i.id = NEW.invoice_id;

  IF v_invoice IS NULL THEN
    RETURN NEW;
  END IF;

  -- Récupérer l'année fiscale active
  SELECT id INTO v_fiscal_year_id
  FROM fiscal_years
  WHERE company_id = NEW.company_id
    AND status = 'open'
    AND CURRENT_DATE BETWEEN start_date AND end_date
  LIMIT 1;

  IF v_fiscal_year_id IS NULL THEN
    RAISE NOTICE 'No active fiscal year found for company %', NEW.company_id;
    RETURN NEW;
  END IF;

  -- Récupérer le journal de banque/caisse
  SELECT id INTO v_journal_id
  FROM accounting_journals
  WHERE company_id = NEW.company_id
    AND journal_type = CASE
      WHEN NEW.payment_method = 'Espèces' THEN 'cash'
      ELSE 'bank'
    END
    AND is_active = true
  LIMIT 1;

  IF v_journal_id IS NULL THEN
    RAISE NOTICE 'No active journal found for company %', NEW.company_id;
    RETURN NEW;
  END IF;

  -- Déterminer le compte de trésorerie
  v_treasury_account := get_payment_method_account(NEW.company_id, NEW.payment_method);

  -- Déterminer le compte client
  v_customer_account := COALESCE(v_settings.default_customer_account, '411000');
  v_customer_name := COALESCE(v_invoice.customer_name, 'Client');

  -- Générer le numéro d'écriture
  v_entry_number := 'PAY-' || TO_CHAR(NEW.payment_date, 'YYYYMMDD') || '-' || SUBSTRING(NEW.id::text, 1, 8);

  -- Créer l'en-tête de l'écriture comptable
  INSERT INTO accounting_entries (
    company_id,
    fiscal_year_id,
    journal_id,
    entry_number,
    entry_date,
    document_reference,
    description,
    status,
    validated_at,
    posted_at,
    created_by,
    validated_by,
    posted_by
  ) VALUES (
    NEW.company_id,
    v_fiscal_year_id,
    v_journal_id,
    v_entry_number,
    NEW.payment_date,
    'FAC-' || v_invoice.invoice_number,
    'Règlement facture ' || v_invoice.invoice_number || ' - ' || v_customer_name,
    CASE WHEN v_settings.auto_validate_entries THEN 'validated' ELSE 'draft' END,
    CASE WHEN v_settings.auto_validate_entries THEN now() ELSE NULL END,
    NULL,
    auth.uid(),
    CASE WHEN v_settings.auto_validate_entries THEN auth.uid() ELSE NULL END,
    NULL
  ) RETURNING id INTO v_entry_id;

  -- Créer les lignes de l'écriture
  -- Ligne 1 : DÉBIT compte de trésorerie (Banque/Caisse)
  INSERT INTO accounting_entry_lines (
    accounting_entry_id,
    company_id,
    line_number,
    account_code,
    account_name,
    description,
    debit_amount,
    credit_amount,
    currency
  ) VALUES (
    v_entry_id,
    NEW.company_id,
    1,
    v_treasury_account,
    (SELECT name FROM chart_of_accounts WHERE company_id = NEW.company_id AND code = v_treasury_account LIMIT 1),
    'Encaissement facture ' || v_invoice.invoice_number,
    NEW.amount,
    0,
    NEW.currency
  );

  -- Ligne 2 : CRÉDIT compte client
  INSERT INTO accounting_entry_lines (
    accounting_entry_id,
    company_id,
    line_number,
    account_code,
    account_name,
    description,
    debit_amount,
    credit_amount,
    currency
  ) VALUES (
    v_entry_id,
    NEW.company_id,
    2,
    v_customer_account,
    v_customer_name,
    'Règlement ' || v_customer_name,
    0,
    NEW.amount,
    NEW.currency
  );

  -- Mettre à jour le paiement avec l'ID de l'écriture comptable
  NEW.accounting_entry_id := v_entry_id;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error creating accounting entry: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Créer le trigger sur la table payments
DROP TRIGGER IF EXISTS trigger_auto_create_payment_accounting ON payments;

CREATE TRIGGER trigger_auto_create_payment_accounting
  BEFORE INSERT ON payments
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_payment_accounting_entry();
