/*
  # Subscriptions and Settings

  1. New Tables
    - `subscription_plans` - Available subscription plans
    - `subscriptions` - Company subscriptions
    - `subscription_payments` - Payment history
    - `company_settings` - Company settings
    - `company_modules` - Enabled modules per company
    
  2. Security
    - Enable RLS on all tables
    - Appropriate access controls
*/

-- Subscription Plans table
CREATE TABLE IF NOT EXISTS subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  price numeric(10,2) NOT NULL,
  billing_period text NOT NULL CHECK (billing_period IN ('monthly', 'yearly')),
  features jsonb DEFAULT '{}',
  max_users integer,
  max_storage_gb integer,
  is_active boolean DEFAULT true,
  trial_days integer DEFAULT 0,
  base_currency text DEFAULT 'GNF',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active subscription plans"
  ON subscription_plans FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'trial', 'active', 'cancelled', 'expired')),
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  trial_end_date date,
  auto_renew boolean DEFAULT true,
  price numeric(10,2) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company subscription"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Subscription Payments table
CREATE TABLE IF NOT EXISTS subscription_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text,
  transaction_id text,
  status text DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company subscription payments"
  ON subscription_payments FOR SELECT
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Company Settings table
CREATE TABLE IF NOT EXISTS company_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL UNIQUE REFERENCES companies(id) ON DELETE CASCADE,
  logo_path text,
  stamp_path text,
  bank_name text,
  bank_account_number text,
  bank_iban text,
  bank_swift text,
  invoice_prefix text DEFAULT 'INV',
  quote_prefix text DEFAULT 'QTE',
  order_prefix text DEFAULT 'CMD',
  invoice_footer text,
  quote_footer text,
  sales_conditions text,
  capital text,
  legal_entity_type text,
  tax_rate numeric(5,2) DEFAULT 0,
  currency text DEFAULT 'GNF',
  date_format text DEFAULT 'DD/MM/YYYY',
  language text DEFAULT 'fr',
  timezone text DEFAULT 'Africa/Conakry',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company settings"
  ON company_settings FOR SELECT
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update their company settings"
  ON company_settings FOR UPDATE
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can insert their company settings"
  ON company_settings FOR INSERT
  TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Company Modules table
CREATE TABLE IF NOT EXISTS company_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  module_name text NOT NULL,
  is_enabled boolean DEFAULT true,
  enabled_at timestamptz DEFAULT now(),
  UNIQUE(company_id, module_name)
);

ALTER TABLE company_modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company modules"
  ON company_modules FOR SELECT
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Insert default subscription plans
INSERT INTO subscription_plans (name, description, price, billing_period, features, max_users, max_storage_gb, trial_days, base_currency) VALUES
  ('Free', 'Plan gratuit pour découvrir Lengo360', 0, 'monthly', '{"crm": false, "accounting": true, "hr": false, "projects": false, "network": false}'::jsonb, 1, 1, 30, 'GNF'),
  ('Starter', 'Pour les petites entreprises', 50000, 'monthly', '{"crm": true, "accounting": true, "hr": false, "projects": false, "network": true}'::jsonb, 5, 10, 14, 'GNF'),
  ('Business', 'Pour les entreprises en croissance', 150000, 'monthly', '{"crm": true, "accounting": true, "hr": true, "projects": true, "network": true}'::jsonb, 20, 50, 14, 'GNF'),
  ('Enterprise', 'Pour les grandes entreprises', 500000, 'monthly', '{"crm": true, "accounting": true, "hr": true, "projects": true, "network": true}'::jsonb, -1, 500, 14, 'GNF')
ON CONFLICT (name) DO NOTHING;

-- Add triggers
CREATE TRIGGER update_subscription_plans_updated_at BEFORE UPDATE ON subscription_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_company_settings_updated_at BEFORE UPDATE ON company_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();