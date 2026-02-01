/*
  # Create Granular Sub-Menu Permissions System

  1. New Tables
    - `sub_menu_items`
      - `id` (uuid, primary key)
      - `module_key` (text) - Module parent (crm, accounting, hr, etc.)
      - `sub_menu_key` (text) - Clé unique du sous-menu
      - `sub_menu_name` (text) - Nom affiché
      - `description` (text) - Description
      - `icon` (text) - Icône lucide-react
      - `route` (text) - Route associée
      - `display_order` (integer) - Ordre d'affichage
      - `is_active` (boolean) - Actif/Inactif
      - `created_at` (timestamp)
      
    - `role_sub_menu_permissions`
      - `id` (uuid, primary key)
      - `role_id` (uuid, foreign key)
      - `sub_menu_id` (uuid, foreign key)
      - `can_view` (boolean) - Peut voir
      - `can_create` (boolean) - Peut créer
      - `can_update` (boolean) - Peut modifier
      - `can_delete` (boolean) - Peut supprimer
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on both tables
    - Add policies for company_id based access

  3. Initial Data
    - Insert default sub-menu items for CRM, Accounting, HR, Stock, Projects, etc.
*/

-- Create sub_menu_items table
CREATE TABLE IF NOT EXISTS sub_menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_key text NOT NULL,
  sub_menu_key text NOT NULL UNIQUE,
  sub_menu_name text NOT NULL,
  description text,
  icon text,
  route text,
  display_order integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create role_sub_menu_permissions table
CREATE TABLE IF NOT EXISTS role_sub_menu_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  sub_menu_id uuid NOT NULL REFERENCES sub_menu_items(id) ON DELETE CASCADE,
  can_view boolean DEFAULT false,
  can_create boolean DEFAULT false,
  can_update boolean DEFAULT false,
  can_delete boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(role_id, sub_menu_id)
);

-- Enable RLS
ALTER TABLE sub_menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_sub_menu_permissions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for sub_menu_items (tous les utilisateurs authentifiés peuvent lire)
CREATE POLICY "Anyone can view sub menu items"
  ON sub_menu_items FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for role_sub_menu_permissions
CREATE POLICY "Users can view sub menu permissions for their company"
  ON role_sub_menu_permissions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM roles
      WHERE roles.id = role_sub_menu_permissions.role_id
      AND roles.company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Admins can manage sub menu permissions"
  ON role_sub_menu_permissions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM roles
      WHERE roles.id = role_sub_menu_permissions.role_id
      AND roles.company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Indexes for performance
CREATE INDEX idx_sub_menu_items_module ON sub_menu_items(module_key);
CREATE INDEX idx_sub_menu_items_active ON sub_menu_items(is_active);
CREATE INDEX idx_role_sub_menu_perms_role ON role_sub_menu_permissions(role_id);
CREATE INDEX idx_role_sub_menu_perms_submenu ON role_sub_menu_permissions(sub_menu_id);

-- Insert CRM sub-menus
INSERT INTO sub_menu_items (module_key, sub_menu_key, sub_menu_name, description, icon, route, display_order) VALUES
('crm', 'crm_dashboard', 'Tableau de bord', 'Vue d''ensemble du CRM', 'LayoutDashboard', '/crm/dashboard', 1),
('crm', 'crm_contacts', 'Contacts', 'Gestion des contacts', 'Users', '/crm/contacts', 2),
('crm', 'crm_opportunities', 'Opportunités', 'Gestion des opportunités', 'TrendingUp', '/crm/opportunities', 3),
('crm', 'crm_tasks', 'Tâches', 'Gestion des tâches', 'CheckSquare', '/crm/tasks', 4),
('crm', 'crm_interactions', 'Interactions', 'Historique des interactions', 'MessageSquare', '/crm/interactions', 5),
('crm', 'crm_calendar', 'Calendrier', 'Calendrier des activités', 'Calendar', '/crm/calendar', 6),
('crm', 'crm_documents', 'Documents', 'Documents CRM', 'FileText', '/crm/documents', 7),
('crm', 'crm_email', 'Emails', 'Gestion des emails', 'Mail', '/crm/emails', 8),
('crm', 'crm_whatsapp', 'WhatsApp', 'Messagerie WhatsApp', 'MessageCircle', '/crm/whatsapp', 9),
('crm', 'crm_reports', 'Rapports', 'Rapports et analyses', 'BarChart3', '/crm/reports', 10);

-- Insert Accounting sub-menus
INSERT INTO sub_menu_items (module_key, sub_menu_key, sub_menu_name, description, icon, route, display_order) VALUES
('accounting', 'accounting_dashboard', 'Tableau de bord', 'Vue d''ensemble comptable', 'LayoutDashboard', '/accounting/dashboard', 1),
('accounting', 'accounting_chart', 'Plan comptable', 'Plan comptable SYSCOHADA', 'BookOpen', '/accounting/chart', 2),
('accounting', 'accounting_journals', 'Journaux', 'Gestion des journaux', 'Book', '/accounting/journals', 3),
('accounting', 'accounting_entries', 'Écritures', 'Saisie des écritures', 'Edit3', '/accounting/entries', 4),
('accounting', 'accounting_ledger', 'Grand livre', 'Grand livre général', 'Library', '/accounting/ledger', 5),
('accounting', 'accounting_trial_balance', 'Balance', 'Balance générale', 'Scale', '/accounting/trial-balance', 6),
('accounting', 'accounting_financial_statements', 'États financiers', 'Bilan et compte de résultat', 'FileText', '/accounting/statements', 7),
('accounting', 'accounting_vat', 'TVA', 'Gestion de la TVA', 'Percent', '/accounting/vat', 8),
('accounting', 'accounting_banks', 'Banques', 'Gestion des comptes bancaires', 'Building2', '/accounting/banks', 9),
('accounting', 'accounting_cash', 'Caisse', 'Gestion de la caisse', 'Wallet', '/accounting/cash', 10),
('accounting', 'accounting_transfers', 'Virements', 'Virements internes/externes', 'ArrowLeftRight', '/accounting/transfers', 11),
('accounting', 'accounting_deposits', 'Borderaux', 'Borderaux de versement', 'FileDown', '/accounting/deposits', 12),
('accounting', 'accounting_expenses', 'Dépenses', 'Dépenses quotidiennes', 'CreditCard', '/accounting/expenses', 13),
('accounting', 'accounting_tax_charges', 'Impôts & taxes', 'Gestion des impôts', 'Receipt', '/accounting/tax-charges', 14);

-- Insert HR sub-menus
INSERT INTO sub_menu_items (module_key, sub_menu_key, sub_menu_name, description, icon, route, display_order) VALUES
('hr', 'hr_dashboard', 'Tableau de bord', 'Vue d''ensemble RH', 'LayoutDashboard', '/hr/dashboard', 1),
('hr', 'hr_employees', 'Employés', 'Gestion des employés', 'Users', '/hr/employees', 2),
('hr', 'hr_recruitment', 'Recrutement', 'Gestion des recrutements', 'UserPlus', '/hr/recruitment', 3),
('hr', 'hr_time_tracking', 'Pointage', 'Suivi du temps', 'Clock', '/hr/time-tracking', 4),
('hr', 'hr_leave_requests', 'Congés', 'Demandes de congés', 'Calendar', '/hr/leave-requests', 5),
('hr', 'hr_expense_reports', 'Notes de frais', 'Notes de frais', 'Receipt', '/hr/expense-reports', 6),
('hr', 'hr_payroll', 'Paie', 'Gestion de la paie', 'DollarSign', '/hr/payroll', 7),
('hr', 'hr_documents', 'Documents RH', 'Documents des employés', 'FileText', '/hr/documents', 8),
('hr', 'hr_assignments', 'Affectations', 'Affectations de tâches', 'ClipboardList', '/hr/assignments', 9),
('hr', 'hr_skills', 'Compétences', 'Gestion des compétences', 'Award', '/hr/skills', 10);

-- Insert Stock sub-menus
INSERT INTO sub_menu_items (module_key, sub_menu_key, sub_menu_name, description, icon, route, display_order) VALUES
('stock', 'stock_dashboard', 'Tableau de bord', 'Vue d''ensemble stock', 'LayoutDashboard', '/stock/dashboard', 1),
('stock', 'stock_warehouses', 'Entrepôts', 'Gestion des entrepôts', 'Warehouse', '/stock/warehouses', 2),
('stock', 'stock_movements', 'Mouvements', 'Mouvements de stock', 'ArrowRightLeft', '/stock/movements', 3),
('stock', 'stock_restock', 'Réapprovisionnement', 'Commandes de réappro', 'PackagePlus', '/stock/restock', 4),
('stock', 'stock_statistics', 'Statistiques', 'Analyses de stock', 'BarChart3', '/stock/statistics', 5);

-- Insert Projects sub-menus
INSERT INTO sub_menu_items (module_key, sub_menu_key, sub_menu_name, description, icon, route, display_order) VALUES
('projects', 'projects_dashboard', 'Tableau de bord', 'Vue d''ensemble projets', 'LayoutDashboard', '/projects/dashboard', 1),
('projects', 'projects_list', 'Projets', 'Liste des projets', 'FolderKanban', '/projects/list', 2),
('projects', 'projects_tasks', 'Tâches', 'Gestion des tâches', 'CheckSquare', '/projects/tasks', 3),
('projects', 'projects_calendar', 'Calendrier', 'Planning des projets', 'Calendar', '/projects/calendar', 4),
('projects', 'projects_reports', 'Rapports', 'Rapports de projet', 'FileText', '/projects/reports', 5);

-- Insert Promotion sub-menus
INSERT INTO sub_menu_items (module_key, sub_menu_key, sub_menu_name, description, icon, route, display_order) VALUES
('promotion', 'promotion_emailing', 'Emailing', 'Campagnes email', 'Mail', '/promotion/emailing', 1),
('promotion', 'promotion_sms', 'SMS', 'Campagnes SMS', 'MessageSquare', '/promotion/sms', 2),
('promotion', 'promotion_notepro', 'Note Pro', 'Notes professionnelles', 'StickyNote', '/promotion/notepro', 3);

-- Insert Legal sub-menus
INSERT INTO sub_menu_items (module_key, sub_menu_key, sub_menu_name, description, icon, route, display_order) VALUES
('legal', 'legal_contracts', 'Contrats', 'Gestion des contrats', 'FileSignature', '/legal/contracts', 1),
('legal', 'legal_disputes', 'Contentieux', 'Gestion des litiges', 'Scale', '/legal/disputes', 2),
('legal', 'legal_consultants', 'Consultants', 'Consultants juridiques', 'UserCheck', '/legal/consultants', 3),
('legal', 'legal_law_firms', 'Cabinets', 'Cabinets d''avocats', 'Building', '/legal/law-firms', 4),
('legal', 'legal_fees', 'Honoraires', 'Gestion des honoraires', 'DollarSign', '/legal/fees', 5);

-- Insert Partnership sub-menus
INSERT INTO sub_menu_items (module_key, sub_menu_key, sub_menu_name, description, icon, route, display_order) VALUES
('partnerships', 'partnerships_partners', 'Partenaires', 'Gestion des partenaires', 'Handshake', '/partnerships/partners', 1),
('partnerships', 'partnerships_contracts', 'Contrats', 'Contrats de partenariat', 'FileText', '/partnerships/contracts', 2),
('partnerships', 'partnerships_opportunities', 'Opportunités', 'Opportunités business', 'TrendingUp', '/partnerships/opportunities', 3),
('partnerships', 'partnerships_activities', 'Activités', 'Activités partenariales', 'Activity', '/partnerships/activities', 4);

-- Create function to get user sub-menu permissions
CREATE OR REPLACE FUNCTION get_user_sub_menu_permissions(user_id uuid)
RETURNS TABLE (
  sub_menu_key text,
  module_key text,
  sub_menu_name text,
  can_view boolean,
  can_create boolean,
  can_update boolean,
  can_delete boolean
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    smi.sub_menu_key,
    smi.module_key,
    smi.sub_menu_name,
    COALESCE(rsmp.can_view, false) as can_view,
    COALESCE(rsmp.can_create, false) as can_create,
    COALESCE(rsmp.can_update, false) as can_update,
    COALESCE(rsmp.can_delete, false) as can_delete
  FROM sub_menu_items smi
  LEFT JOIN role_sub_menu_permissions rsmp ON rsmp.sub_menu_id = smi.id
  LEFT JOIN roles r ON r.id = rsmp.role_id
  LEFT JOIN profiles p ON p.role_id = r.id
  WHERE p.id = user_id
    AND smi.is_active = true
  ORDER BY smi.module_key, smi.display_order;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_role_sub_menu_permissions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER role_sub_menu_permissions_updated_at
  BEFORE UPDATE ON role_sub_menu_permissions
  FOR EACH ROW
  EXECUTE FUNCTION update_role_sub_menu_permissions_updated_at();
