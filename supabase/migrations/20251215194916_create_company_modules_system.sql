/*
  # Create Company Modules System

  1. New Tables
    - `available_modules`
      - `id` (uuid, primary key)
      - `module_code` (text, unique) - code technique du module (ex: 'pos', 'inventory')
      - `module_name` (text) - nom d'affichage
      - `description` (text) - description du module
      - `icon` (text) - nom de l'icône lucide
      - `is_active` (boolean) - si le module est disponible
      - `auto_enable_for_sectors` (text[]) - secteurs qui activent automatiquement ce module
      - `created_at` (timestamptz)

    - `company_modules`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `module_code` (text, references available_modules)
      - `is_enabled` (boolean) - si activé pour cette entreprise
      - `enabled_at` (timestamptz) - date d'activation
      - `enabled_by` (uuid) - qui a activé (portal admin ou auto)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Companies can read their own modules
    - Portal admins can manage all modules
*/

-- Create available_modules table
CREATE TABLE IF NOT EXISTS available_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_code text UNIQUE NOT NULL,
  module_name text NOT NULL,
  description text,
  icon text DEFAULT 'Package',
  is_active boolean DEFAULT true,
  auto_enable_for_sectors text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Create company_modules table
CREATE TABLE IF NOT EXISTS company_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  module_code text REFERENCES available_modules(module_code) ON DELETE CASCADE NOT NULL,
  is_enabled boolean DEFAULT true,
  enabled_at timestamptz DEFAULT now(),
  enabled_by uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, module_code)
);

-- Enable RLS
ALTER TABLE available_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_modules ENABLE ROW LEVEL SECURITY;

-- RLS Policies for available_modules
CREATE POLICY "Anyone can view active modules"
  ON available_modules FOR SELECT
  USING (is_active = true);

-- RLS Policies for company_modules
CREATE POLICY "Users can view their company modules"
  ON company_modules FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Service role can manage all company modules"
  ON company_modules FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Insert default modules
INSERT INTO available_modules (module_code, module_name, description, icon, auto_enable_for_sectors) VALUES
  ('pos', 'Point de Vente (POS)', 'Système de caisse et gestion des ventes en temps réel', 'ShoppingCart', ARRAY['Hôtellerie et Restauration', 'Commerce et Distribution']),
  ('advanced_inventory', 'Gestion de Stock Avancée', 'Gestion avancée des stocks avec lots et séries', 'Package', ARRAY[]::text[]),
  ('hr_advanced', 'RH Avancé', 'Gestion avancée des ressources humaines', 'Users', ARRAY[]::text[]),
  ('analytics_pro', 'Analytics Pro', 'Analyses et rapports avancés', 'BarChart3', ARRAY[]::text[]);

-- Create function to auto-enable modules based on business sector
CREATE OR REPLACE FUNCTION auto_enable_modules_for_sector()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert modules that should be auto-enabled based on business sector
  INSERT INTO company_modules (company_id, module_code, enabled_by)
  SELECT
    NEW.id,
    module_code,
    NULL
  FROM available_modules
  WHERE is_active = true
    AND NEW.business_sector = ANY(auto_enable_for_sectors)
  ON CONFLICT (company_id, module_code) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-enable modules when company is created/updated
CREATE TRIGGER trigger_auto_enable_modules
  AFTER INSERT OR UPDATE OF business_sector ON companies
  FOR EACH ROW
  EXECUTE FUNCTION auto_enable_modules_for_sector();

-- Create updated_at trigger for company_modules
CREATE TRIGGER update_company_modules_updated_at
  BEFORE UPDATE ON company_modules
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
