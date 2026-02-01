/*
  # Fix Function Search Path for Security

  This migration fixes the search_path for functions to prevent security issues.
  Functions with mutable search_path can be exploited by malicious users.

  ## Changes
  - Set immutable search_path for all functions
  - Add SECURITY DEFINER where appropriate
*/

-- Fix update_updated_at_column function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Fix check_entry_balance function
CREATE OR REPLACE FUNCTION check_entry_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;