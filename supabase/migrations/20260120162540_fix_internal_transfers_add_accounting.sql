/*
  # Amélioration des Virements Internes avec Comptabilisation Automatique
  
  1. Problème
    - La table internal_transfers manque des colonnes importantes
    - Pas de comptabilisation automatique des virements internes
    - Pas de currency pour gérer les devises
  
  2. Solution
    - Ajouter les colonnes manquantes : currency, accounting_entry_id, created_by
    - Créer un trigger de comptabilisation automatique
    - Écriture comptable : DÉBIT compte destination, CRÉDIT compte source
  
  3. Exemple d'écriture
    - Virement de UBA vers Ecobank de 100 000 GNF
    - DÉBIT 521002 (Ecobank) : 100 000 GNF
    - CRÉDIT 521001 (UBA) : 100 000 GNF
*/

-- Ajouter les colonnes manquantes
ALTER TABLE internal_transfers
ADD COLUMN IF NOT EXISTS currency text DEFAULT 'GNF',
ADD COLUMN IF NOT EXISTS accounting_entry_id uuid REFERENCES accounting_entries(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES profiles(id) ON DELETE SET NULL;

-- Créer un index pour l'accounting_entry_id
CREATE INDEX IF NOT EXISTS idx_internal_transfers_accounting_entry 
ON internal_transfers(accounting_entry_id);

-- Fonction de comptabilisation automatique des virements internes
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
  SELECT id, bank_name, account_number, currency
  INTO v_from_bank
  FROM banks
  WHERE id = NEW.from_account_id;

  SELECT id, bank_name, account_number, currency
  INTO v_to_bank
  FROM banks
  WHERE id = NEW.to_account_id;

  IF v_from_bank IS NULL OR v_to_bank IS NULL THEN
    RAISE NOTICE 'Bank accounts not found for transfer %', NEW.id;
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
    v_to_bank.account_number,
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
    v_from_bank.account_number,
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

-- Créer le trigger pour la comptabilisation automatique
DROP TRIGGER IF EXISTS trigger_auto_internal_transfer_accounting ON internal_transfers;

CREATE TRIGGER trigger_auto_internal_transfer_accounting
  BEFORE INSERT ON internal_transfers
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_internal_transfer_accounting_entry();

-- Mettre à jour le statut par défaut
ALTER TABLE internal_transfers
ALTER COLUMN status SET DEFAULT 'completed';
