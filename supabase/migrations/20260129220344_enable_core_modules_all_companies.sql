/*
  # Activer les modules de base pour toutes les entreprises

  1. Changes
    - Active automatiquement les modules de base pour toutes les entreprises existantes
    - Modules activés: dashboard, clients, prospects, quotes, orders, invoices, payments,
      users, settings, projects, crm, communication, accounting, workspace, support

  2. Logic
    - Pour chaque entreprise, insère les modules de base dans company_modules
    - Si le module existe déjà, il est activé (is_enabled = true)
*/

-- Liste des modules de base à activer pour toutes les entreprises
DO $$
DECLARE
  company_record RECORD;
  base_modules TEXT[] := ARRAY[
    'dashboard',
    'clients',
    'prospects',
    'suppliers',
    'quotes',
    'orders',
    'invoices',
    'supplier_invoices',
    'payments',
    'accounting',
    'accounting_dashboard',
    'chart_of_accounts',
    'journal_entries',
    'general_ledger',
    'trial_balance',
    'local_bank',
    'cash_register',
    'vat',
    'statistics',
    'projects',
    'crm',
    'crm_contacts',
    'crm_opportunities',
    'crm_emails',
    'crm_calendar',
    'crm_reports',
    'communication',
    'sms_marketing',
    'emailing',
    'note_pro',
    'legal',
    'contracts',
    'disputes',
    'legal_fees',
    'partnerships',
    'resources',
    'network',
    'network_directory',
    'network_messaging',
    'network_opportunities',
    'network_analytics',
    'workspace',
    'users',
    'settings',
    'support',
    'ai_tokens',
    'data_import'
  ];
  current_module TEXT;
BEGIN
  -- Pour chaque entreprise existante
  FOR company_record IN SELECT id FROM companies
  LOOP
    -- Pour chaque module de base
    FOREACH current_module IN ARRAY base_modules
    LOOP
      -- Activer le module si il existe dans available_modules
      IF EXISTS (SELECT 1 FROM available_modules WHERE available_modules.module_code = current_module AND is_active = true) THEN
        INSERT INTO company_modules (company_id, module_code, is_enabled)
        VALUES (company_record.id, current_module, true)
        ON CONFLICT (company_id, module_code) DO UPDATE
        SET is_enabled = true;
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- Créer une fonction pour activer automatiquement les modules de base lors de la création d'une entreprise
CREATE OR REPLACE FUNCTION auto_enable_core_modules()
RETURNS TRIGGER AS $$
DECLARE
  base_modules TEXT[] := ARRAY[
    'dashboard',
    'clients',
    'prospects',
    'suppliers',
    'quotes',
    'orders',
    'invoices',
    'supplier_invoices',
    'payments',
    'accounting',
    'accounting_dashboard',
    'chart_of_accounts',
    'journal_entries',
    'general_ledger',
    'trial_balance',
    'local_bank',
    'cash_register',
    'vat',
    'statistics',
    'projects',
    'crm',
    'crm_contacts',
    'crm_opportunities',
    'crm_emails',
    'crm_calendar',
    'crm_reports',
    'communication',
    'sms_marketing',
    'emailing',
    'note_pro',
    'legal',
    'contracts',
    'disputes',
    'legal_fees',
    'partnerships',
    'resources',
    'network',
    'network_directory',
    'network_messaging',
    'network_opportunities',
    'network_analytics',
    'workspace',
    'users',
    'settings',
    'support',
    'ai_tokens',
    'data_import'
  ];
  current_module TEXT;
BEGIN
  -- Pour chaque module de base
  FOREACH current_module IN ARRAY base_modules
  LOOP
    -- Activer le module si il existe dans available_modules
    IF EXISTS (SELECT 1 FROM available_modules WHERE available_modules.module_code = current_module AND is_active = true) THEN
      INSERT INTO company_modules (company_id, module_code, is_enabled)
      VALUES (NEW.id, current_module, true)
      ON CONFLICT (company_id, module_code) DO NOTHING;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger pour activer les modules lors de la création d'une entreprise
DROP TRIGGER IF EXISTS trigger_auto_enable_core_modules ON companies;
CREATE TRIGGER trigger_auto_enable_core_modules
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION auto_enable_core_modules();