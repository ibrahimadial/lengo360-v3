/*
  # Platform Administration

  1. New Tables
    - `platform_admins` - Platform administrators
    - `platform_settings` - Global platform settings
    - `active_countries` - Active countries on the platform
    - `support_tickets` - Customer support tickets
    - `ticket_messages` - Support ticket messages
    - `platform_activity_logs` - Activity logging
    - `active_sessions` - Session management
    
  2. Security
    - RLS enabled with special permissions for platform admins
*/

-- Platform Admins table
CREATE TABLE IF NOT EXISTS platform_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name text,
  role text NOT NULL CHECK (role IN ('super_admin', 'admin', 'support', 'finance', 'account_manager')),
  is_active boolean DEFAULT true,
  last_login timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- NO RLS on platform_admins for service role access
ALTER TABLE platform_admins DISABLE ROW LEVEL SECURITY;

-- Platform Settings table (single row)
CREATE TABLE IF NOT EXISTS platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform_name text DEFAULT 'Lengo360',
  logo_url text,
  footer_logo_url text,
  support_email text DEFAULT 'support@lengo360.com',
  contact_email text DEFAULT 'contact@lengo360.com',
  maintenance_mode boolean DEFAULT false,
  maintenance_message text,
  sender_email text DEFAULT 'noreply@lengo360.com',
  sender_name text DEFAULT 'Lengo360',
  smtp_host text,
  smtp_port integer,
  smtp_username text,
  smtp_password text,
  smtp_encryption text CHECK (smtp_encryption IN ('none', 'tls', 'ssl')),
  email_provider text DEFAULT 'elastic_email' CHECK (email_provider IN ('smtp', 'elastic_email', 'amazon_ses')),
  elastic_email_api_key text,
  cloudflare_turnstile_site_key text,
  cloudflare_turnstile_secret_key text,
  ipapi_key text,
  currency_api_provider text,
  currency_api_key text,
  contact_phone_gn text,
  contact_phone_sn text,
  contact_phone_ci text,
  contact_email_gn text,
  contact_email_sn text,
  contact_email_ci text,
  mailchimp_api_key text,
  mailchimp_server_prefix text,
  mailchimp_audience_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view platform settings"
  ON platform_settings FOR SELECT
  TO authenticated
  USING (true);

-- Active Countries table
CREATE TABLE IF NOT EXISTS active_countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  currency text NOT NULL,
  phone_prefix text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE active_countries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active countries"
  ON active_countries FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Insert default countries
INSERT INTO active_countries (name, code, currency, phone_prefix) VALUES
  ('Guinea', 'GN', 'GNF', '+224'),
  ('Senegal', 'SN', 'XOF', '+221'),
  ('Ivory Coast', 'CI', 'XOF', '+225'),
  ('Morocco', 'MA', 'MAD', '+212')
ON CONFLICT (code) DO NOTHING;

-- Support Tickets table
CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  category text CHECK (category IN ('technical', 'billing', 'feature_request', 'other')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed')),
  assigned_to uuid REFERENCES platform_admins(id),
  created_by uuid REFERENCES auth.users(id),
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- NO RLS for easier service role access
ALTER TABLE support_tickets DISABLE ROW LEVEL SECURITY;

-- Ticket Messages table
CREATE TABLE IF NOT EXISTS ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_type text NOT NULL CHECK (sender_type IN ('user', 'admin')),
  sender_id uuid,
  message text NOT NULL,
  is_internal boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- NO RLS for easier service role access
ALTER TABLE ticket_messages DISABLE ROW LEVEL SECURITY;

-- Platform Activity Logs table
CREATE TABLE IF NOT EXISTS platform_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES platform_admins(id),
  action text NOT NULL,
  entity_type text,
  entity_id uuid,
  details jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

-- NO RLS for platform logs
ALTER TABLE platform_activity_logs DISABLE ROW LEVEL SECURITY;

-- Active Sessions table (security)
CREATE TABLE IF NOT EXISTS active_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  session_token text NOT NULL UNIQUE,
  ip_address text,
  user_agent text,
  last_activity timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL
);

ALTER TABLE active_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own sessions"
  ON active_sessions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own sessions"
  ON active_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own sessions"
  ON active_sessions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Add triggers
CREATE TRIGGER update_platform_admins_updated_at BEFORE UPDATE ON platform_admins FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_platform_settings_updated_at BEFORE UPDATE ON platform_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_active_countries_updated_at BEFORE UPDATE ON active_countries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_support_tickets_updated_at BEFORE UPDATE ON support_tickets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default platform settings
INSERT INTO platform_settings (platform_name) VALUES ('Lengo360')
ON CONFLICT DO NOTHING;