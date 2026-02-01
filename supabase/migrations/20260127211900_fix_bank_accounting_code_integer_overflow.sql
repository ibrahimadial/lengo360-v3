/*
  # Fix Bank Accounting Code Integer Overflow

  1. Changes
    - Modify assign_bank_accounting_code() function to use bigint instead of integer
    - This fixes the error when bank accounting codes exceed integer max value (2147483647)
  
  2. Details
    - Replace ::integer casts with ::bigint
    - Ensures large accounting codes can be handled properly
*/

CREATE OR REPLACE FUNCTION assign_bank_accounting_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_next_code text;
  v_base_code text := '52100'; -- Base pour les comptes bancaires
  v_counter bigint; -- Changed from integer to bigint
BEGIN
  -- Si un code est déjà fourni, le garder
  IF NEW.accounting_account_code IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- Trouver le prochain numéro disponible pour cette entreprise
  SELECT COALESCE(MAX(SUBSTRING(accounting_account_code FROM '[0-9]+$')::bigint), 0) + 1 -- Changed to bigint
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
