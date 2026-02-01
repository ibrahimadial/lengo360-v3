/*
  # Insert Default Departments and Roles

  ## Overview
  Creates default departments and roles with predefined permissions for each company.

  ## Default Departments Created
  1. Direction Générale - Top management
  2. Commercial / Ventes - Sales and commercial activities
  3. Comptabilité / Finance - Accounting and finance
  4. Ressources Humaines - HR management
  5. Juridique - Legal affairs
  6. Production / Opérations - Operations and production
  7. IT / Système d'Information - IT department
  8. Marketing / Communication - Marketing activities
  9. Logistique / Achats - Logistics and purchasing
  10. Service Client - Customer service

  ## Default Roles Created
  1. Super Administrateur - Full access to everything
  2. Directeur Général - Executive access
  3. Directeur Commercial - Sales and commercial access
  4. Directeur Financier - Finance and accounting access
  5. Responsable RH - HR management access
  6. Directeur Juridique - Legal affairs access
  7. Chef de Projet - Project management access
  8. Comptable - Accounting access
  9. Commercial - Sales access
  10. Employé - Basic employee access

  ## Permissions Assignment
  - Each role is assigned appropriate module permissions
  - Super Admin has full access
  - Other roles have specific module access based on their responsibilities
*/

-- Function to create default departments for a company
CREATE OR REPLACE FUNCTION create_default_departments(p_company_id uuid)
RETURNS void AS $$
BEGIN
  INSERT INTO departments (company_id, name, description)
  VALUES
    (p_company_id, 'Direction Générale', 'Direction et management de l''entreprise'),
    (p_company_id, 'Commercial / Ventes', 'Équipe commerciale et ventes'),
    (p_company_id, 'Comptabilité / Finance', 'Gestion comptable et financière'),
    (p_company_id, 'Ressources Humaines', 'Gestion du personnel et RH'),
    (p_company_id, 'Juridique', 'Affaires juridiques et conformité'),
    (p_company_id, 'Production / Opérations', 'Opérations et production'),
    (p_company_id, 'IT / Système d''Information', 'Informatique et systèmes'),
    (p_company_id, 'Marketing / Communication', 'Marketing et communication'),
    (p_company_id, 'Logistique / Achats', 'Logistique et achats'),
    (p_company_id, 'Service Client', 'Support et service client')
  ON CONFLICT DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create default roles for a company
CREATE OR REPLACE FUNCTION create_default_roles(p_company_id uuid)
RETURNS void AS $$
DECLARE
  v_super_admin_role_id uuid;
  v_dg_role_id uuid;
  v_commercial_dir_role_id uuid;
  v_financial_dir_role_id uuid;
  v_hr_dir_role_id uuid;
  v_legal_dir_role_id uuid;
  v_project_mgr_role_id uuid;
  v_accountant_role_id uuid;
  v_sales_role_id uuid;
  v_employee_role_id uuid;
  v_module record;
BEGIN
  -- Create Super Admin role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Super Administrateur', 'Accès complet à tous les modules', true)
  RETURNING id INTO v_super_admin_role_id;

  -- Create Directeur Général role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Directeur Général', 'Direction générale avec accès étendu', false)
  RETURNING id INTO v_dg_role_id;

  -- Create Directeur Commercial role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Directeur Commercial', 'Direction commerciale et ventes', false)
  RETURNING id INTO v_commercial_dir_role_id;

  -- Create Directeur Financier role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Directeur Financier', 'Direction financière et comptable', false)
  RETURNING id INTO v_financial_dir_role_id;

  -- Create Responsable RH role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Responsable RH', 'Gestion des ressources humaines', false)
  RETURNING id INTO v_hr_dir_role_id;

  -- Create Directeur Juridique role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Directeur Juridique', 'Direction juridique', false)
  RETURNING id INTO v_legal_dir_role_id;

  -- Create Chef de Projet role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Chef de Projet', 'Gestion de projets', false)
  RETURNING id INTO v_project_mgr_role_id;

  -- Create Comptable role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Comptable', 'Gestion comptable', false)
  RETURNING id INTO v_accountant_role_id;

  -- Create Commercial role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Commercial', 'Ventes et relation client', false)
  RETURNING id INTO v_sales_role_id;

  -- Create Employé role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Employé', 'Accès de base', false)
  RETURNING id INTO v_employee_role_id;

  -- Assign permissions for Directeur Général (all modules with full permissions)
  FOR v_module IN SELECT id, name FROM modules WHERE name != 'settings'
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_dg_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assign permissions for Directeur Commercial
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'clients', 'prospects', 'quotes', 'orders', 'invoices', 'crm', 'products', 'shipments')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_commercial_dir_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assign permissions for Directeur Financier
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'invoices', 'payments', 'accounting', 'suppliers')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_financial_dir_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assign permissions for Responsable RH
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'hr', 'workplace')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_hr_dir_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assign permissions for Directeur Juridique
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'legal', 'partnerships')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_legal_dir_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assign permissions for Chef de Projet
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'projects', 'workplace')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_project_mgr_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assign permissions for Comptable
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'invoices', 'payments', 'accounting', 'suppliers')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_accountant_role_id, v_module.id, true, 
      CASE WHEN v_module.name IN ('invoices', 'payments', 'accounting') THEN true ELSE false END,
      CASE WHEN v_module.name IN ('invoices', 'payments', 'accounting') THEN true ELSE false END,
      false);
  END LOOP;

  -- Assign permissions for Commercial
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'clients', 'prospects', 'quotes', 'orders', 'products', 'crm')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_sales_role_id, v_module.id, true, true, true, false);
  END LOOP;

  -- Assign permissions for Employé (basic access)
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'workplace')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_employee_role_id, v_module.id, true, false, false, false);
  END LOOP;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create default departments and roles for new companies
CREATE OR REPLACE FUNCTION trigger_create_default_org_structure()
RETURNS trigger AS $$
BEGIN
  PERFORM create_default_departments(NEW.id);
  PERFORM create_default_roles(NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS create_org_structure_on_company_insert ON companies;

-- Create trigger on companies table
CREATE TRIGGER create_org_structure_on_company_insert
AFTER INSERT ON companies
FOR EACH ROW
EXECUTE FUNCTION trigger_create_default_org_structure();

-- Create default departments and roles for existing companies
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies
  LOOP
    PERFORM create_default_departments(company_record.id);
    PERFORM create_default_roles(company_record.id);
  END LOOP;
END $$;
