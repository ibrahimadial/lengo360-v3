/*
  # Correction Complète des Fonctions de Comptabilisation Automatique
  
  1. Problème
    - Les fonctions utilisent les mauvais noms de colonnes
    - accounting_entry_lines utilise : entry_id, account_number, label, debit, credit
    - Pas : accounting_entry_id, account_code, account_name, description, debit_amount, credit_amount
  
  2. Solution
    - Corriger toutes les fonctions de comptabilisation automatique
    - Utiliser les bons noms de colonnes
*/

-- 1. Fonction de comptabilisation des virements internes (CORRIGÉE)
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
    reference,
    description,
    status,
    validated_at,
    validated_by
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
    CASE WHEN v_settings.auto_validate_entries THEN COALESCE(NEW.created_by, auth.uid()) ELSE NULL END
  ) RETURNING id INTO v_entry_id;

  -- Créer les lignes de l'écriture
  -- Ligne 1 : DÉBIT compte de destination (entrée d'argent)
  INSERT INTO accounting_entry_lines (
    entry_id,
    company_id,
    line_number,
    account_number,
    label,
    debit,
    credit
  ) VALUES (
    v_entry_id,
    NEW.company_id,
    1,
    v_to_bank.accounting_account_code,
    'Virement reçu de ' || v_from_bank.bank_name,
    NEW.amount,
    0
  );

  -- Ligne 2 : CRÉDIT compte source (sortie d'argent)
  INSERT INTO accounting_entry_lines (
    entry_id,
    company_id,
    line_number,
    account_number,
    label,
    debit,
    credit
  ) VALUES (
    v_entry_id,
    NEW.company_id,
    2,
    v_from_bank.accounting_account_code,
    'Virement envoyé vers ' || v_to_bank.bank_name,
    0,
    NEW.amount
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

-- 2. Fonction de comptabilisation des paiements (CORRIGÉE)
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
  v_treasury_account_name text;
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

  -- Récupérer le journal de banque ou caisse selon le compte de destination
  SELECT id INTO v_journal_id
  FROM accounting_journals
  WHERE company_id = NEW.company_id
    AND journal_type = CASE
      WHEN NEW.destination_account_code LIKE '571%' THEN 'cash'
      WHEN NEW.payment_method = 'Espèces' AND NEW.destination_account_code IS NULL THEN 'cash'
      ELSE 'bank'
    END
    AND is_active = true
  LIMIT 1;

  IF v_journal_id IS NULL THEN
    RAISE NOTICE 'No active journal found for company %', NEW.company_id;
    RETURN NEW;
  END IF;

  -- Déterminer le compte de trésorerie avec la fonction améliorée
  SELECT account_code, account_name
  INTO v_treasury_account, v_treasury_account_name
  FROM get_payment_destination_account(
    NEW.company_id,
    NEW.payment_method,
    NEW.destination_bank_id,
    NEW.destination_account_code
  );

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
    reference,
    description,
    status,
    validated_at,
    validated_by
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
    CASE WHEN v_settings.auto_validate_entries THEN auth.uid() ELSE NULL END
  ) RETURNING id INTO v_entry_id;

  -- Créer les lignes de l'écriture
  -- Ligne 1 : DÉBIT compte de trésorerie (Banque/Caisse/Lengo Pay)
  INSERT INTO accounting_entry_lines (
    entry_id,
    company_id,
    line_number,
    account_number,
    label,
    debit,
    credit,
    customer_id,
    invoice_id,
    payment_id
  ) VALUES (
    v_entry_id,
    NEW.company_id,
    1,
    v_treasury_account,
    'Encaissement facture ' || v_invoice.invoice_number,
    NEW.amount,
    0,
    v_invoice.customer_id,
    NEW.invoice_id,
    NEW.id
  );

  -- Ligne 2 : CRÉDIT compte client
  INSERT INTO accounting_entry_lines (
    entry_id,
    company_id,
    line_number,
    account_number,
    label,
    debit,
    credit,
    customer_id,
    invoice_id,
    payment_id
  ) VALUES (
    v_entry_id,
    NEW.company_id,
    2,
    v_customer_account,
    'Règlement ' || v_customer_name,
    0,
    NEW.amount,
    v_invoice.customer_id,
    NEW.invoice_id,
    NEW.id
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
