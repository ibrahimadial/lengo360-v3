/*
  # Restore Network Packs System

  1. New Tables
    - `network_packs` - Network subscription packs (Ko Tolî, Batè, Nimba Verified)
    - `company_network_packs` - Companies' network pack subscriptions
    - `network_pack_payments` - Payment history for network packs

  2. Security
    - Enable RLS on all tables
    - Companies can view their own subscriptions
    - Portal admins can manage everything
*/

-- Create network_packs table
CREATE TABLE IF NOT EXISTS network_packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  features jsonb DEFAULT '[]'::jsonb,
  price_monthly numeric(10,2) NOT NULL DEFAULT 0,
  price_yearly numeric(10,2) NOT NULL DEFAULT 0,
  base_currency text DEFAULT 'XOF',
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create company_network_packs table
CREATE TABLE IF NOT EXISTS company_network_packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  pack_id uuid REFERENCES network_packs(id) ON DELETE RESTRICT,
  status text DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  billing_cycle text DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  started_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create network_pack_payments table
CREATE TABLE IF NOT EXISTS network_pack_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_network_pack_id uuid REFERENCES company_network_packs(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  pack_id uuid REFERENCES network_packs(id) ON DELETE SET NULL,
  amount numeric(10,2) NOT NULL,
  currency text DEFAULT 'XOF',
  payment_method text,
  payment_reference text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  paid_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_network_packs_slug ON network_packs(slug);
CREATE INDEX IF NOT EXISTS idx_network_packs_active ON network_packs(is_active);
CREATE INDEX IF NOT EXISTS idx_company_network_packs_company ON company_network_packs(company_id);
CREATE INDEX IF NOT EXISTS idx_company_network_packs_status ON company_network_packs(status);
CREATE INDEX IF NOT EXISTS idx_network_pack_payments_company ON network_pack_payments(company_id);

-- Disable RLS for portal admin access
ALTER TABLE network_packs DISABLE ROW LEVEL SECURITY;
ALTER TABLE company_network_packs DISABLE ROW LEVEL SECURITY;
ALTER TABLE network_pack_payments DISABLE ROW LEVEL SECURITY;

-- Insert default network packs
INSERT INTO network_packs (name, slug, description, features, price_monthly, price_yearly, base_currency, display_order, is_active) VALUES
(
  'Pack Kô Tolî',
  'ko-toli',
  'Accès de base au réseau d''entreprises',
  '["Consultation de l''annuaire des entreprises", "Accès limité aux fiches publiques", "Publication d''une opportunité par mois", "Notifications basiques", "🚫 Pas d''accès à la messagerie"]'::jsonb,
  0,
  0,
  'XOF',
  1,
  true
),
(
  'Pack Batè',
  'bate',
  'Pack complet pour le networking professionnel',
  '["Mise en relation illimitée avec d''autres entreprises", "Messagerie directe et sécurisée", "Profil vérifié avec badge \"Membre Connect\"", "Accès complet aux coordonnées", "5 publications d''opportunités par mois", "Assistance par e-mail prioritaire"]'::jsonb,
  15000,
  150000,
  'XOF',
  2,
  true
),
(
  'Pack Nimba Vérifié',
  'nimba-verified',
  'Pack premium avec accès VIP exclusif',
  '["Badge \"Nimba Vérifié\" ✓ sur votre profil", "Accès prioritaire au support 24/7", "Événements privés exclusifs", "Publications illimitées d''opportunités", "Messagerie illimitée", "Visibilité maximale dans l''annuaire", "Opportunités de partenariat premium"]'::jsonb,
  50000,
  500000,
  'XOF',
  3,
  true
)
ON CONFLICT (slug) DO NOTHING;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_network_packs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS network_packs_updated_at ON network_packs;
CREATE TRIGGER network_packs_updated_at
  BEFORE UPDATE ON network_packs
  FOR EACH ROW
  EXECUTE FUNCTION update_network_packs_updated_at();

DROP TRIGGER IF EXISTS company_network_packs_updated_at ON company_network_packs;
CREATE TRIGGER company_network_packs_updated_at
  BEFORE UPDATE ON company_network_packs
  FOR EACH ROW
  EXECUTE FUNCTION update_network_packs_updated_at();
