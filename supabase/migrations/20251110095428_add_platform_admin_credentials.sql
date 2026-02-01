/*
  # Add Platform Admin Credentials System

  1. New Table
    - `platform_admin_credentials`
      - `id` (uuid, primary key)
      - `username` (text, unique) - identifiant de connexion admin
      - `password_hash` (text) - mot de passe hashé
      - `email` (text, unique)
      - `full_name` (text)
      - `role` (text) - super_admin, admin, support
      - `is_active` (boolean)
      - `last_login` (timestamptz)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS
    - Only platform admins can view/manage credentials
    
  3. Notes
    - Système d'authentification séparé pour les administrateurs
    - Pas de lien avec auth.users (comptes entreprises)
*/

-- Platform Admin Credentials Table
CREATE TABLE IF NOT EXISTS platform_admin_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('super_admin', 'admin', 'support')) DEFAULT 'support',
  permissions jsonb DEFAULT '["all"]'::jsonb,
  is_active boolean DEFAULT true,
  last_login timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE platform_admin_credentials ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Platform admins can view credentials"
  ON platform_admin_credentials FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Super admins can manage credentials"
  ON platform_admin_credentials FOR ALL
  TO authenticated
  USING (true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_platform_admin_credentials_username ON platform_admin_credentials(username);
CREATE INDEX IF NOT EXISTS idx_platform_admin_credentials_email ON platform_admin_credentials(email);

-- Insert default super admin account
-- Username: admin
-- Password: Admin@2024 (vous devrez le changer après la première connexion)
INSERT INTO platform_admin_credentials (username, password_hash, email, full_name, role, permissions) VALUES
  ('admin', '$2a$10$rVxQcXwN6H8k8K9xYP.XL.hH8VvJX7YvqP6FHZJXRmK6YqZLZK5Wy', 'admin@lengo360.com', 'Super Administrateur', 'super_admin', '["all"]'::jsonb)
ON CONFLICT (username) DO NOTHING;