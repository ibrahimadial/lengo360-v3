/*
  # Correction Finale - Ajouter account_id dans les écritures
  
  La colonne account_id est NOT NULL dans accounting_entry_lines.
  Il faut récupérer l'ID du compte depuis chart_of_accounts.
*/

-- Fonction de comptabilisation des virements internes (AVEC account_id)
CREATE OR REPLACE FUNCTION auto_create_internal_transfer_accounting_entry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_settings record;
  v_from_bank record;
  v_to_bank record;
  v_from_account_id uuid;
  v_to_account_id uuid;
  v_fiscal_year_id uuid;
  v_journal_id uuid;
  v_entry_id uuid;
  v_entry_number text;
BEGIN
  -- Paramètres
  SELECT * INTO v_settings
  FROM company_settings
  WHERE company_id = NEW.company_id;

  IF v_settings IS NULL OR v_settings.auto_accounting_enabled = false THEN
    RETURN NEW;
  END IF;

  -- Banques
  SELECT id, bank_name, account_number, accounting_account_code, currency
  INTO v_from_bank
  FROM banks
  WHERE id = NEW.from_account_id;

  SELECT id, bank_name, account_number, accounting_account_code, currency
  INTO v_to_bank
  FROM banks
  WHERE id = NEW.to_account_id;

  IF v_from_bank IS NULL OR v_to_bank IS NULL OR 
     v_from_bank.accounting_account_code IS NULL OR v_to_bank.accounting_account_code IS NULL THEN
    RETURN NEW;
  END IF;

  -- Récupérer les account_id depuis le plan comptable
  SELECT id INTO v_from_account_id
  FROM chart_of_accounts
  WHERE company_id = NEW.company_id
    AND account_number = v_from_bank.accounting_account_code
  LIMIT 1;

  SELECT id INTO v_to_account_id
  FROM chart_of_accounts
  WHERE company_id = NEW.company_id
    AND account_number = v_to_bank.accounting_account_code
  LIMIT 1;

  IF v_from_account_id IS NULL OR v_to_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Année fiscale
  SELECT id INTO v_fiscal_year_id
  FROM fiscal_years
  WHERE company_id = NEW.company_id
    AND status = 'open'
    AND CURRENT_DATE BETWEEN start_date AND end_date
  LIMIT 1;

  IF v_fiscal_year_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Journal
  SELECT id INTO v_journal_id
  FROM accounting_journals
  WHERE company_id = NEW.company_id
    AND journal_type IN ('bank', 'general')
    AND is_active = true
  ORDER BY CASE WHEN journal_type = 'bank' THEN 1 ELSE 2 END
  LIMIT 1;

  IF v_journal_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Numéro d'écriture
  v_entry_number := 'VIR-' || TO_CHAR(NEW.transfer_date, 'YYYYMMDD') || '-' || SUBSTRING(NEW.id::text, 1, 8);

  -- Créer l'écriture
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
    validated_by,
    created_by
  ) VALUES (
    NEW.company_id,
    v_fiscal_year_id,
    v_journal_id,
    v_entry_number,
    NEW.transfer_date,
    COALESCE(NEW.reference_number, v_entry_number),
    COALESCE(NEW.description, 'Virement interne de ' || v_from_bank.bank_name || ' vers ' || v_to_bank.bank_name),
    CASE WHEN v_settings.auto_validate_entries THEN 'validated' ELSE 'draft' END,
    CASE WHEN v_settings.auto_validate_entries THEN now() ELSE NULL END,
    CASE WHEN v_settings.auto_validate_entries THEN COALESCE(NEW.created_by, auth.uid()) ELSE NULL END,
    COALESCE(NEW.created_by, auth.uid())
  ) RETURNING id INTO v_entry_id;

  -- Ligne 1 : DÉBIT compte destination
  INSERT INTO accounting_entry_lines (
    entry_id,
    company_id,
    line_number,
    account_id,
    account_number,
    label,
    debit,
    credit
  ) VALUES (
    v_entry_id,
    NEW.company_id,
    1,
    v_to_account_id,
    v_to_bank.accounting_account_code,
    'Virement reçu de ' || v_from_bank.bank_name,
    NEW.amount,
    0
  );

  -- Ligne 2 : CRÉDIT compte source
  INSERT INTO accounting_entry_lines (
    entry_id,
    company_id,
    line_number,
    account_id,
    account_number,
    label,
    debit,
    credit
  ) VALUES (
    v_entry_id,
    NEW.company_id,
    2,
    v_from_account_id,
    v_from_bank.accounting_account_code,
    'Virement envoyé vers ' || v_to_bank.bank_name,
    0,
    NEW.amount
  );

  NEW.accounting_entry_id := v_entry_id;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NEW;
END;
$$;

-- Fonction de comptabilisation des paiements (AVEC account_id)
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
  v_treasury_account_id uuid;
  v_customer_account text;
  v_customer_account_id uuid;
  v_customer_name text;
BEGIN
  -- Paramètres
  SELECT * INTO v_settings
  FROM company_settings
  WHERE company_id = NEW.company_id;

  IF v_settings IS NULL OR v_settings.auto_accounting_enabled = false THEN
    RETURN NEW;
  END IF;

  -- Facture
  SELECT i.*, c.name as customer_name
  INTO v_invoice
  FROM invoices i
  LEFT JOIN customers c ON i.customer_id = c.id
  WHERE i.id = NEW.invoice_id;

  IF v_invoice IS NULL THEN
    RETURN NEW;
  END IF;

  -- Année fiscale
  SELECT id INTO v_fiscal_year_id
  FROM fiscal_years
  WHERE company_id = NEW.company_id
    AND status = 'open'
    AND CURRENT_DATE BETWEEN start_date AND end_date
  LIMIT 1;

  IF v_fiscal_year_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Journal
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
    RETURN NEW;
  END IF;

  -- Compte de trésorerie
  SELECT account_code, account_name
  INTO v_treasury_account, v_treasury_account_name
  FROM get_payment_destination_account(
    NEW.company_id,
    NEW.payment_method,
    NEW.destination_bank_id,
    NEW.destination_account_code
  );

  -- Récupérer l'ID du compte de trésorerie
  SELECT id INTO v_treasury_account_id
  FROM chart_of_accounts
  WHERE company_id = NEW.company_id
    AND account_number = v_treasury_account
  LIMIT 1;

  -- Compte client
  v_customer_account := COALESCE(v_settings.default_customer_account, '411000');
  v_customer_name := COALESCE(v_invoice.customer_name, 'Client');

  -- Récupérer l'ID du compte client
  SELECT id INTO v_customer_account_id
  FROM chart_of_accounts
  WHERE company_id = NEW.company_id
    AND account_number = v_customer_account
  LIMIT 1;

  IF v_treasury_account_id IS NULL OR v_customer_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Numéro d'écriture
  v_entry_number := 'PAY-' || TO_CHAR(NEW.payment_date, 'YYYYMMDD') || '-' || SUBSTRING(NEW.id::text, 1, 8);

  -- Créer l'écriture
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
    validated_by,
    created_by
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
    CASE WHEN v_settings.auto_validate_entries THEN auth.uid() ELSE NULL END,
    auth.uid()
  ) RETURNING id INTO v_entry_id;

  -- Ligne 1 : DÉBIT trésorerie
  INSERT INTO accounting_entry_lines (
    entry_id,
    company_id,
    line_number,
    account_id,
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
    v_treasury_account_id,
    v_treasury_account,
    'Encaissement facture ' || v_invoice.invoice_number,
    NEW.amount,
    0,
    v_invoice.customer_id,
    NEW.invoice_id,
    NEW.id
  );

  -- Ligne 2 : CRÉDIT client
  INSERT INTO accounting_entry_lines (
    entry_id,
    company_id,
    line_number,
    account_id,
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
    v_customer_account_id,
    v_customer_account,
    'Règlement ' || v_customer_name,
    0,
    NEW.amount,
    v_invoice.customer_id,
    NEW.invoice_id,
    NEW.id
  );

  NEW.accounting_entry_id := v_entry_id;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NEW;
END;
$$;
