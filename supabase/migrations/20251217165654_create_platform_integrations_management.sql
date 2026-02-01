/*
  # Platform Integrations Management System

  1. New Tables
    - `platform_integrations`
      - Stores available integrations at platform level
      - Each integration can be enabled/disabled by portal admins
      - Includes configuration and metadata

  2. Security
    - Disable RLS for portal admin access
    - Public read access for checking availability

  3. Features
    - Portal admins can enable/disable integrations
    - Support for different integration types
    - Version and feature management
*/

-- Platform Integrations Table
CREATE TABLE IF NOT EXISTS platform_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_type text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  icon_name text,
  color text,
  is_available boolean DEFAULT false,
  is_beta boolean DEFAULT false,
  features jsonb DEFAULT '[]'::jsonb,
  requirements jsonb DEFAULT '{}'::jsonb,
  documentation_url text,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Disable RLS for portal admin access
ALTER TABLE platform_integrations DISABLE ROW LEVEL SECURITY;

-- Insert default integrations
INSERT INTO platform_integrations (integration_type, name, description, icon_name, color, is_available, is_beta, features, sort_order)
VALUES
  (
    'email',
    'Email',
    'Synchronisez vos emails avec le CRM pour un suivi automatique',
    'Mail',
    'bg-red-500',
    false,
    true,
    '["Synchronisation automatique", "Suivi des emails", "Templates de réponse"]'::jsonb,
    1
  ),
  (
    'whatsapp',
    'WhatsApp Business',
    'Intégrez WhatsApp pour communiquer avec vos contacts',
    'MessageSquare',
    'bg-green-500',
    true,
    false,
    '["Messages directs", "Notifications", "Historique des conversations"]'::jsonb,
    2
  ),
  (
    'calendar',
    'Calendrier',
    'Synchronisez avec Google Calendar ou Outlook',
    'Calendar',
    'bg-blue-500',
    false,
    true,
    '["Sync bi-directionnelle", "Rappels automatiques", "Planification de réunions"]'::jsonb,
    3
  ),
  (
    'database',
    'Import/Export',
    'Importez et exportez vos données CRM',
    'Database',
    'bg-cyan-500',
    true,
    false,
    '["Import CSV/Excel", "Export JSON/CSV", "Backup automatique"]'::jsonb,
    4
  ),
  (
    'zapier',
    'Zapier',
    'Connectez plus de 3000 applications',
    'Zap',
    'bg-orange-500',
    false,
    true,
    '["Automatisation", "Workflows personnalisés", "Déclencheurs multiples"]'::jsonb,
    5
  ),
  (
    'webhook',
    'Webhooks',
    'Recevez des notifications en temps réel',
    'Link',
    'bg-gray-600',
    false,
    true,
    '["Événements en temps réel", "API REST", "Documentation complète"]'::jsonb,
    6
  );

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_platform_integrations_available ON platform_integrations(is_available);
CREATE INDEX IF NOT EXISTS idx_platform_integrations_type ON platform_integrations(integration_type);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_platform_integrations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
CREATE TRIGGER update_platform_integrations_updated_at
  BEFORE UPDATE ON platform_integrations
  FOR EACH ROW
  EXECUTE FUNCTION update_platform_integrations_updated_at();
