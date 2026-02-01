/*
  # Ajouter le code comptable aux comptes bancaires
  
  1. Problème
    - Les comptes bancaires n'ont pas de lien avec le plan comptable
    - `account_number` est le numéro de compte bancaire réel, pas le code comptable
    - Les virements internes ne peuvent pas créer d'écriture sans code comptable
  
  2. Solution
    - Ajouter `accounting_account_code` dans la table banks
    - Créer des comptes comptables pour chaque banque existante
    - Par défaut : 521001 pour UBA, 521002 pour Ecobank, etc.
*/

-- Ajouter la colonne accounting_account_code
ALTER TABLE banks
ADD COLUMN IF NOT EXISTS accounting_account_code text;

-- Créer un index
CREATE INDEX IF NOT EXISTS idx_banks_accounting_code ON banks(accounting_account_code);

-- Fonction pour générer automatiquement un code comptable pour une nouvelle banque
CREATE OR REPLACE FUNCTION assign_bank_accounting_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_next_code text;
  v_base_code text := '52100'; -- Base pour les comptes bancaires
  v_counter integer;
BEGIN
  -- Si un code est déjà fourni, le garder
  IF NEW.accounting_account_code IS NOT NULL THEN
    RETURN NEW;
  END IF;
  
  -- Trouver le prochain numéro disponible pour cette entreprise
  SELECT COALESCE(MAX(SUBSTRING(accounting_account_code FROM '[0-9]+$')::integer), 0) + 1
  INTO v_counter
  FROM banks
  WHERE company_id = NEW.company_id
    AND accounting_account_code LIKE v_base_code || '%';
  
  -- Générer le code (521001, 521002, 521003, etc.)
  NEW.accounting_account_code := v_base_code || v_counter::text;
  
  -- Créer le compte dans le plan comptable
  INSERT INTO chart_of_accounts (
    company_id,
    account_number,
    account_name,
    account_class,
    account_type,
    parent_account,
    is_active,
    description
  ) VALUES (
    NEW.company_id,
    NEW.accounting_account_code,
    NEW.bank_name || ' - ' || NEW.account_number,
    5,
    'asset',
    '521',
    true,
    'Compte bancaire ' || NEW.bank_name
  )
  ON CONFLICT DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger
DROP TRIGGER IF EXISTS trigger_assign_bank_accounting_code ON banks;

CREATE TRIGGER trigger_assign_bank_accounting_code
  BEFORE INSERT ON banks
  FOR EACH ROW
  EXECUTE FUNCTION assign_bank_accounting_code();

-- Assigner des codes comptables aux banques existantes
UPDATE banks
SET accounting_account_code = '521001'
WHERE bank_name = 'UBA'
  AND accounting_account_code IS NULL;

UPDATE banks
SET accounting_account_code = '521002'
WHERE bank_name LIKE '%Ecobank%'
  AND accounting_account_code IS NULL;

-- Créer les comptes dans le plan comptable pour les banques existantes
INSERT INTO chart_of_accounts (company_id, account_number, account_name, account_class, account_type, parent_account, is_active)
SELECT 
  b.company_id,
  '521001',
  'UBA - ' || b.account_number,
  5,
  'asset',
  '521',
  true
FROM banks b
WHERE b.bank_name = 'UBA'
  AND NOT EXISTS (
    SELECT 1 FROM chart_of_accounts 
    WHERE company_id = b.company_id AND account_number = '521001'
  );

INSERT INTO chart_of_accounts (company_id, account_number, account_name, account_class, account_type, parent_account, is_active)
SELECT 
  b.company_id,
  '521002',
  'Ecobank - ' || b.account_number,
  5,
  'asset',
  '521',
  true
FROM banks b
WHERE b.bank_name LIKE '%Ecobank%'
  AND NOT EXISTS (
    SELECT 1 FROM chart_of_accounts 
    WHERE company_id = b.company_id AND account_number = '521002'
  );

-- Mettre à jour la fonction de virement interne pour utiliser accounting_account_code
CREATE OR REPLACE FUNCTION auto_create_internal_transfer_accounting_entry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_settings record;
  v_from_bank record;
  v_to_bank record;
  v_fiscal_year_id uuid;
  v_journal_id uuid;
  v_entry_id uuid;
  v_entry_number text;
BEGIN
  -- Récupérer les paramètres de l'entreprise
  SELECT * INTO v_settings
  FROM company_settings
  WHERE company_id = NEW.company_id;

  -- Vérifier si la comptabilisation auto est activée
  IF v_settings IS NULL OR v_settings.auto_accounting_enabled = false THEN
    RETURN NEW;
  END IF;

  -- Récupérer les informations des comptes bancaires
  SELECT id, bank_name, account_number, accounting_account_code, currency
  INTO v_from_bank
  FROM banks
  WHERE id = NEW.from_account_id;

  SELECT id, bank_name, account_number, accounting_account_code, currency
  INTO v_to_bank
  FROM banks
  WHERE id = NEW.to_account_id;

  IF v_from_bank IS NULL OR v_to_bank IS NULL THEN
    RAISE NOTICE 'Bank accounts not found for transfer %', NEW.id;
    RETURN NEW;
  END IF;

  -- Vérifier que les comptes ont des codes comptables
  IF v_from_bank.accounting_account_code IS NULL OR v_to_bank.accounting_account_code IS NULL THEN
    RAISE NOTICE 'Missing accounting codes for banks in transfer %', NEW.id;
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

  -- Récupérer le journal de banque (OD ou Bank)
  SELECT id INTO v_journal_id
  FROM accounting_journals
  WHERE company_id = NEW.company_id
    AND journal_type IN ('bank', 'general')
    AND is_active = true
  ORDER BY CASE WHEN journal_type = 'bank' THEN 1 ELSE 2 END
  LIMIT 1;

  IF v_journal_id IS NULL THEN
    RAISE NOTICE 'No active bank or general journal found for company %', NEW.company_id;
    RETURN NEW;
  END IF;

  -- Générer le numéro d'écriture
  v_entry_number := 'VIR-' || TO_CHAR(NEW.transfer_date, 'YYYYMMDD') || '-' || SUBSTRING(NEW.id::text, 1, 8);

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
    NEW.transfer_date,
    COALESCE(NEW.reference_number, v_entry_number),
    COALESCE(
      NEW.description,
      'Virement interne de ' || v_from_bank.bank_name || ' vers ' || v_to_bank.bank_name
    ),
    CASE WHEN v_settings.auto_validate_entries THEN 'validated' ELSE 'draft' END,
    CASE WHEN v_settings.auto_validate_entries THEN now() ELSE NULL END,
    NULL,
    COALESCE(NEW.created_by, auth.uid()),
    CASE WHEN v_settings.auto_validate_entries THEN COALESCE(NEW.created_by, auth.uid()) ELSE NULL END,
    NULL
  ) RETURNING id INTO v_entry_id;

  -- Créer les lignes de l'écriture
  -- Ligne 1 : DÉBIT compte de destination (entrée d'argent)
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
    v_to_bank.accounting_account_code,
    v_to_bank.bank_name || ' - ' || v_to_bank.account_number,
    'Virement reçu de ' || v_from_bank.bank_name,
    NEW.amount,
    0,
    COALESCE(NEW.currency, v_to_bank.currency, 'GNF')
  );

  -- Ligne 2 : CRÉDIT compte source (sortie d'argent)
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
    v_from_bank.accounting_account_code,
    v_from_bank.bank_name || ' - ' || v_from_bank.account_number,
    'Virement envoyé vers ' || v_to_bank.bank_name,
    0,
    NEW.amount,
    COALESCE(NEW.currency, v_from_bank.currency, 'GNF')
  );

  -- Mettre à jour le virement avec l'ID de l'écriture comptable
  NEW.accounting_entry_id := v_entry_id;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error creating accounting entry for internal transfer: %', SQLERRM;
    RETURN NEW;
END;
$$;
