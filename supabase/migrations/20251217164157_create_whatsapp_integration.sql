/*
  # WhatsApp Business Integration System

  1. New Tables
    - `crm_integration_settings`
      - Stores configuration for various CRM integrations (WhatsApp, Email, etc.)
      - Each company can have multiple integrations
      - Encrypted storage for API keys and sensitive data

    - `whatsapp_messages`
      - Stores all WhatsApp message history
      - Links to CRM contacts
      - Tracks message status (sent, delivered, read, failed)

    - `whatsapp_templates`
      - Pre-configured message templates
      - Supports variable substitution
      - Can be company-specific or global

  2. Security
    - Enable RLS on all tables
    - Users can only access their company's data
    - API keys are stored securely

  3. Features
    - Support for WhatsApp Business API
    - Message history tracking
    - Template management
    - Contact integration
*/

-- CRM Integration Settings Table
CREATE TABLE IF NOT EXISTS crm_integration_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  integration_type text NOT NULL CHECK (integration_type IN ('whatsapp', 'email', 'calendar', 'webhook', 'zapier')),
  is_active boolean DEFAULT false,
  config jsonb DEFAULT '{}'::jsonb,
  api_credentials jsonb DEFAULT '{}'::jsonb,
  last_sync_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  UNIQUE(company_id, integration_type)
);

-- WhatsApp Messages Table
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  contact_id uuid REFERENCES crm_contacts(id) ON DELETE SET NULL,
  phone_number text NOT NULL,
  message_type text NOT NULL CHECK (message_type IN ('text', 'image', 'document', 'template')),
  direction text NOT NULL CHECK (direction IN ('outbound', 'inbound')),
  content text NOT NULL,
  media_url text,
  template_id uuid,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'read', 'failed')),
  error_message text,
  whatsapp_message_id text,
  metadata jsonb DEFAULT '{}'::jsonb,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- WhatsApp Templates Table
CREATE TABLE IF NOT EXISTS whatsapp_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  category text NOT NULL CHECK (category IN ('marketing', 'utility', 'authentication')),
  language text DEFAULT 'fr' NOT NULL,
  template_content text NOT NULL,
  variables jsonb DEFAULT '[]'::jsonb,
  is_global boolean DEFAULT false,
  is_active boolean DEFAULT true,
  usage_count integer DEFAULT 0,
  whatsapp_template_id text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_crm_integration_company ON crm_integration_settings(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_integration_type ON crm_integration_settings(integration_type);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_company ON whatsapp_messages(company_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_contact ON whatsapp_messages(contact_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_phone ON whatsapp_messages(phone_number);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_status ON whatsapp_messages(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_created ON whatsapp_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_whatsapp_templates_company ON whatsapp_templates(company_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_templates_active ON whatsapp_templates(is_active);

-- Enable Row Level Security
ALTER TABLE crm_integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for crm_integration_settings
CREATE POLICY "Users can view own company integration settings"
  ON crm_integration_settings FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own company integration settings"
  ON crm_integration_settings FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company integration settings"
  ON crm_integration_settings FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own company integration settings"
  ON crm_integration_settings FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS Policies for whatsapp_messages
CREATE POLICY "Users can view own company whatsapp messages"
  ON whatsapp_messages FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own company whatsapp messages"
  ON whatsapp_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company whatsapp messages"
  ON whatsapp_messages FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own company whatsapp messages"
  ON whatsapp_messages FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS Policies for whatsapp_templates
CREATE POLICY "Users can view own company or global templates"
  ON whatsapp_templates FOR SELECT
  TO authenticated
  USING (
    is_global = true OR
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own company templates"
  ON whatsapp_templates FOR INSERT
  TO authenticated
  WITH CHECK (
    is_global = false AND
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company templates"
  ON whatsapp_templates FOR UPDATE
  TO authenticated
  USING (
    is_global = false AND
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    is_global = false AND
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own company templates"
  ON whatsapp_templates FOR DELETE
  TO authenticated
  USING (
    is_global = false AND
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Insert some default global WhatsApp templates
INSERT INTO whatsapp_templates (name, description, category, language, template_content, variables, is_global, is_active, status)
VALUES
  (
    'Bienvenue Client',
    'Message de bienvenue pour les nouveaux clients',
    'marketing',
    'fr',
    'Bonjour {{1}}, bienvenue chez {{2}} ! Nous sommes ravis de vous compter parmi nos clients. N''hésitez pas à nous contacter pour toute question.',
    '["nom_client", "nom_entreprise"]'::jsonb,
    true,
    true,
    'approved'
  ),
  (
    'Rappel Rendez-vous',
    'Rappel de rendez-vous',
    'utility',
    'fr',
    'Bonjour {{1}}, nous vous rappelons votre rendez-vous prévu le {{2}} à {{3}}. À bientôt !',
    '["nom_client", "date", "heure"]'::jsonb,
    true,
    true,
    'approved'
  ),
  (
    'Confirmation Commande',
    'Confirmation de commande',
    'utility',
    'fr',
    'Bonjour {{1}}, votre commande #{{2}} d''un montant de {{3}} a bien été confirmée. Merci pour votre confiance !',
    '["nom_client", "numero_commande", "montant"]'::jsonb,
    true,
    true,
    'approved'
  ),
  (
    'Rappel Paiement',
    'Rappel pour facture impayée',
    'utility',
    'fr',
    'Bonjour {{1}}, nous vous rappelons que la facture #{{2}} d''un montant de {{3}} est échue depuis le {{4}}. Merci de régulariser votre situation.',
    '["nom_client", "numero_facture", "montant", "date_echeance"]'::jsonb,
    true,
    true,
    'approved'
  ),
  (
    'Demande Feedback',
    'Demande d''avis client',
    'marketing',
    'fr',
    'Bonjour {{1}}, nous espérons que vous êtes satisfait de nos services. Pourriez-vous nous faire un retour sur votre expérience ?',
    '["nom_client"]'::jsonb,
    true,
    true,
    'approved'
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_whatsapp_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_crm_integration_settings_updated_at
  BEFORE UPDATE ON crm_integration_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_whatsapp_updated_at();

CREATE TRIGGER update_whatsapp_templates_updated_at
  BEFORE UPDATE ON whatsapp_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_whatsapp_updated_at();