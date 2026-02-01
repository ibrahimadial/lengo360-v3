/*
  # User Management System with Roles and Permissions

  ## Overview
  Creates a comprehensive user management system with departments, roles, and module permissions.

  ## New Tables

  ### 1. `departments`
  - `id` (uuid, primary key)
  - `company_id` (uuid, foreign key to companies)
  - `name` (text) - Department name (e.g., "Sales", "Accounting", "HR")
  - `description` (text) - Department description
  - `created_at` (timestamptz)

  ### 2. `roles`
  - `id` (uuid, primary key)
  - `company_id` (uuid, foreign key to companies)
  - `name` (text) - Role name (e.g., "Admin", "Manager", "Employee")
  - `description` (text) - Role description
  - `is_admin` (boolean) - If true, has access to all modules
  - `created_at` (timestamptz)

  ### 3. `modules`
  - `id` (uuid, primary key)
  - `name` (text) - Module identifier (e.g., "invoices", "quotes", "crm")
  - `display_name` (text) - Display name for UI
  - `description` (text) - Module description
  - `icon` (text) - Icon name for UI
  - `created_at` (timestamptz)

  ### 4. `role_permissions`
  - `id` (uuid, primary key)
  - `role_id` (uuid, foreign key to roles)
  - `module_id` (uuid, foreign key to modules)
  - `can_view` (boolean) - Can view the module
  - `can_create` (boolean) - Can create records
  - `can_edit` (boolean) - Can edit records
  - `can_delete` (boolean) - Can delete records
  - `created_at` (timestamptz)

  ### 5. `user_profiles` (extends existing profiles table)
  - Adds columns to existing profiles table:
    - `department_id` (uuid, foreign key to departments)
    - `role_id` (uuid, foreign key to roles)
    - `is_active` (boolean) - User account status
    - `last_login` (timestamptz) - Last login timestamp

  ## Security
  - Enable RLS on all tables
  - Admin users can manage all users in their company
  - Users can view their own profile
  - Module access is controlled by role permissions
*/

-- Create departments table
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Create roles table
CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  is_admin boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE(company_id, name)
);

-- Create modules table
CREATE TABLE IF NOT EXISTS modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  display_name text NOT NULL,
  description text,
  icon text,
  created_at timestamptz DEFAULT now()
);

-- Create role_permissions table
CREATE TABLE IF NOT EXISTS role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id uuid REFERENCES roles(id) ON DELETE CASCADE NOT NULL,
  module_id uuid REFERENCES modules(id) ON DELETE CASCADE NOT NULL,
  can_view boolean DEFAULT false,
  can_create boolean DEFAULT false,
  can_edit boolean DEFAULT false,
  can_delete boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE(role_id, module_id)
);

-- Add columns to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'department_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN department_id uuid REFERENCES departments(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'role_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN role_id uuid REFERENCES roles(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_active boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'last_login'
  ) THEN
    ALTER TABLE profiles ADD COLUMN last_login timestamptz;
  END IF;
END $$;

-- Enable RLS
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for departments
CREATE POLICY "Users can view departments in their company"
  ON departments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admin users can create departments"
  ON departments FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT p.company_id FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() AND r.is_admin = true
    )
  );

CREATE POLICY "Admin users can update departments"
  ON departments FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT p.company_id FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() AND r.is_admin = true
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT p.company_id FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() AND r.is_admin = true
    )
  );

CREATE POLICY "Admin users can delete departments"
  ON departments FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT p.company_id FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() AND r.is_admin = true
    )
  );

-- RLS Policies for roles
CREATE POLICY "Users can view roles in their company"
  ON roles FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admin users can create roles"
  ON roles FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT p.company_id FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() AND r.is_admin = true
    )
  );

CREATE POLICY "Admin users can update roles"
  ON roles FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT p.company_id FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() AND r.is_admin = true
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT p.company_id FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() AND r.is_admin = true
    )
  );

CREATE POLICY "Admin users can delete roles"
  ON roles FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT p.company_id FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() AND r.is_admin = true
    )
  );

-- RLS Policies for modules (read-only for all authenticated users)
CREATE POLICY "Authenticated users can view modules"
  ON modules FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for role_permissions
CREATE POLICY "Users can view permissions for their company roles"
  ON role_permissions FOR SELECT
  TO authenticated
  USING (
    role_id IN (
      SELECT r.id FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      WHERE p.id = auth.uid()
    )
  );

CREATE POLICY "Admin users can create role permissions"
  ON role_permissions FOR INSERT
  TO authenticated
  WITH CHECK (
    role_id IN (
      SELECT r.id FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      JOIN roles user_role ON p.role_id = user_role.id
      WHERE p.id = auth.uid() AND user_role.is_admin = true
    )
  );

CREATE POLICY "Admin users can update role permissions"
  ON role_permissions FOR UPDATE
  TO authenticated
  USING (
    role_id IN (
      SELECT r.id FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      JOIN roles user_role ON p.role_id = user_role.id
      WHERE p.id = auth.uid() AND user_role.is_admin = true
    )
  )
  WITH CHECK (
    role_id IN (
      SELECT r.id FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      JOIN roles user_role ON p.role_id = user_role.id
      WHERE p.id = auth.uid() AND user_role.is_admin = true
    )
  );

CREATE POLICY "Admin users can delete role permissions"
  ON role_permissions FOR DELETE
  TO authenticated
  USING (
    role_id IN (
      SELECT r.id FROM roles r
      JOIN profiles p ON r.company_id = p.company_id
      JOIN roles user_role ON p.role_id = user_role.id
      WHERE p.id = auth.uid() AND user_role.is_admin = true
    )
  );

-- Insert default modules
INSERT INTO modules (name, display_name, description, icon) VALUES
  ('dashboard', 'Tableau de bord', 'Vue d''ensemble de l''activité', 'LayoutDashboard'),
  ('clients', 'Clients', 'Gestion des clients', 'Users'),
  ('prospects', 'Prospects', 'Gestion des prospects', 'UserPlus'),
  ('quotes', 'Devis', 'Création et gestion des devis', 'FileText'),
  ('orders', 'Commandes', 'Gestion des commandes', 'ShoppingCart'),
  ('invoices', 'Factures', 'Création et gestion des factures', 'Receipt'),
  ('payments', 'Paiements', 'Suivi des paiements', 'CreditCard'),
  ('products', 'Produits & Services', 'Catalogue de produits et services', 'Package'),
  ('stock', 'Gestion de stock', 'Gestion des stocks et inventaire', 'Archive'),
  ('shipments', 'Expéditions', 'Gestion des expéditions', 'Truck'),
  ('suppliers', 'Fournisseurs', 'Gestion des fournisseurs', 'Building'),
  ('accounting', 'Comptabilité', 'Gestion comptable', 'Calculator'),
  ('crm', 'CRM', 'Gestion de la relation client', 'Users'),
  ('projects', 'Projets', 'Gestion de projets', 'FolderKanban'),
  ('hr', 'Ressources Humaines', 'Gestion RH', 'UserCircle'),
  ('legal', 'Juridique', 'Gestion juridique', 'Scale'),
  ('partnerships', 'Partenariats', 'Gestion des partenariats', 'Handshake'),
  ('network', 'Réseau', 'Réseau professionnel', 'Network'),
  ('resources', 'Ressources', 'Ressources et documentation', 'BookOpen'),
  ('promotion', 'Promotion', 'Marketing et communication', 'Megaphone'),
  ('workplace', 'Workplace', 'Espace de travail collaboratif', 'Building2'),
  ('settings', 'Paramètres', 'Configuration du système', 'Settings')
ON CONFLICT (name) DO NOTHING;
