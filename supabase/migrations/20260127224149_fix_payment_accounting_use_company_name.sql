/*
  # Correction de la comptabilisation automatique : utiliser le nom de l'entreprise

  1. Modifications
    - Modifier la fonction `auto_create_payment_accounting_entry` pour utiliser le nom de l'entreprise (company_name) du client
    - Au lieu d'utiliser `c.name` (nom de la personne), utiliser `c.company_name` (nom de l'entreprise)
    - Si company_name est vide, on utilise le nom de la personne en fallback

  2. Impact
    - Les libellés des écritures comptables afficheront "Règlement [Entreprise]" au lieu de "Règlement [Nom Prénom]"
*/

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
  v_treasury_account_name text;
BEGIN
  -- Récupérer les paramètres de l'entreprise
  SELECT * INTO v_settings
  FROM company_settings
  WHERE company_id = NEW.company_id;

  -- Vérifier si la comptabilisation auto est activée
  IF v_settings IS NULL OR v_settings.auto_accounting_enabled = false THEN
    RETURN NEW;
  END IF;

  -- Récupérer les infos de la facture avec le nom de l'entreprise du client
  SELECT
    i.*,
    COALESCE(NULLIF(c.company_name, ''), c.name) as customer_name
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

  -- Récupérer le nom du compte de trésorerie
  SELECT account_name INTO v_treasury_account_name
  FROM accounting_plan
  WHERE company_id = NEW.company_id
    AND account_number = v_treasury_account
  LIMIT 1;

  -- Si le compte n'existe pas dans le plan comptable, utiliser un nom par défaut
  IF v_treasury_account_name IS NULL THEN
    v_treasury_account_name := CASE
      WHEN NEW.payment_method = 'Espèces' THEN 'Caisse'
      ELSE 'Banque'
    END;
  END IF;

  -- Déterminer le compte client et son nom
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
    v_treasury_account_name,
    'Encaissement facture ' || v_invoice.invoice_number,
    NEW.amount,
    0,
    NEW.currency
  );

  -- Ligne 2 : CRÉDIT compte client (maintenant avec le nom de l'entreprise)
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