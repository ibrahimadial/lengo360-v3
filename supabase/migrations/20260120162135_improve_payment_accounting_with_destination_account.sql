/*
  # Amélioration du Système de Comptabilisation des Paiements
  
  1. Problème Actuel
    - Le système se base uniquement sur la méthode de paiement (Espèces → Caisse, Virement → Banque)
    - Mais un client peut déposer des espèces à la banque
    - Les paiements Lengo Pay doivent aller dans un compte Lengo Pay spécifique
  
  2. Solution
    - Ajouter une colonne `destination_bank_id` dans `payments` pour spécifier le compte bancaire
    - Créer un compte "Lengo Pay" dans le plan comptable SYSCOHADA
    - Modifier la fonction de comptabilisation pour utiliser le compte de destination
  
  3. Nouvelles Colonnes
    - `payments.destination_bank_id` : ID du compte bancaire de destination (nullable)
    - `payments.destination_account_code` : Code comptable de destination (prioritaire sur bank_id)
  
  4. Nouveau Compte
    - 521200 - Lengo Pay (pour tous les paiements en ligne)
*/

-- Ajouter les colonnes de destination dans la table payments
ALTER TABLE payments
ADD COLUMN IF NOT EXISTS destination_bank_id uuid REFERENCES banks(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS destination_account_code text,
ADD COLUMN IF NOT EXISTS destination_account_name text;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_payments_destination_bank ON payments(destination_bank_id);

-- Créer le compte Lengo Pay dans le plan comptable SYSCOHADA pour toutes les entreprises
INSERT INTO chart_of_accounts (company_id, account_number, account_name, account_class, account_type, parent_account, is_active)
SELECT 
  c.id,
  '521200',
  'Lengo Pay - Compte de paiement en ligne',
  5,
  'asset',
  '521',
  true
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM chart_of_accounts 
  WHERE company_id = c.id AND account_number = '521200'
);

-- Fonction améliorée : Récupérer le compte de destination selon le contexte
CREATE OR REPLACE FUNCTION get_payment_destination_account(
  p_company_id uuid,
  p_payment_method text,
  p_destination_bank_id uuid,
  p_destination_account_code text
) RETURNS TABLE(account_code text, account_name text)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_account_code text;
  v_account_name text;
BEGIN
  -- 1. Si un code comptable de destination est spécifié directement, l'utiliser
  IF p_destination_account_code IS NOT NULL THEN
    SELECT account_number, account_name INTO v_account_code, v_account_name
    FROM chart_of_accounts
    WHERE company_id = p_company_id
      AND account_number = p_destination_account_code
      AND is_active = true
    LIMIT 1;
    
    IF v_account_code IS NOT NULL THEN
      RETURN QUERY SELECT v_account_code, v_account_name;
      RETURN;
    END IF;
  END IF;
  
  -- 2. Si un compte bancaire est spécifié, utiliser son compte comptable
  IF p_destination_bank_id IS NOT NULL THEN
    SELECT b.account_number, b.bank_name || ' - ' || b.account_number
    INTO v_account_code, v_account_name
    FROM banks b
    WHERE b.id = p_destination_bank_id
      AND b.company_id = p_company_id
      AND b.is_active = true;
    
    IF v_account_code IS NOT NULL THEN
      RETURN QUERY SELECT v_account_code, v_account_name;
      RETURN;
    END IF;
  END IF;
  
  -- 3. Sinon, utiliser le mapping par défaut selon la méthode de paiement
  SELECT pma.account_code, pma.account_name
  INTO v_account_code, v_account_name
  FROM payment_method_accounts pma
  WHERE pma.company_id = p_company_id
    AND pma.payment_method = p_payment_method
    AND pma.is_active = true
  LIMIT 1;
  
  IF v_account_code IS NOT NULL THEN
    RETURN QUERY SELECT v_account_code, v_account_name;
    RETURN;
  END IF;
  
  -- 4. Par défaut, retourner Caisse pour Espèces, Banque pour le reste
  IF p_payment_method = 'Espèces' THEN
    v_account_code := '571000';
    v_account_name := 'Caisse principale';
  ELSE
    v_account_code := '521000';
    v_account_name := 'Banque locale';
  END IF;
  
  RETURN QUERY SELECT v_account_code, v_account_name;
END;
$$;

-- Fonction améliorée de génération automatique de l'écriture comptable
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

  -- Déterminer le compte de trésorerie avec la nouvelle fonction améliorée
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
  -- Ligne 1 : DÉBIT compte de trésorerie (Banque/Caisse/Lengo Pay)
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

-- Ajouter le mapping Lengo Pay dans payment_method_accounts
INSERT INTO payment_method_accounts (company_id, payment_method, account_code, account_name)
SELECT
  c.id,
  'Lengo Pay',
  '521200',
  'Lengo Pay - Compte de paiement en ligne'
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM payment_method_accounts
  WHERE company_id = c.id AND payment_method = 'Lengo Pay'
);
