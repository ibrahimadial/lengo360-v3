/*
  # Intégration Email-CRM

  1. Nouvelles Tables
    - `crm_emails`
      - `id` (uuid, primary key)
      - `company_id` (uuid, référence companies)
      - `contact_id` (uuid, référence crm_contacts, nullable)
      - `opportunity_id` (uuid, référence crm_opportunities, nullable)
      - `subject` (text)
      - `from_email` (text)
      - `to_email` (text)
      - `cc_email` (text, nullable)
      - `bcc_email` (text, nullable)
      - `body` (text)
      - `html_body` (text, nullable)
      - `direction` (text: 'inbound' ou 'outbound')
      - `status` (text: 'sent', 'received', 'draft', 'failed')
      - `sent_at` (timestamptz, nullable)
      - `received_at` (timestamptz, nullable)
      - `attachments` (jsonb, nullable)
      - `message_id` (text, unique, nullable)
      - `thread_id` (text, nullable)
      - `created_by` (uuid, référence profiles)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Modifications Tables Existantes
    - Ajouter `last_contact_date` à crm_contacts
    - Ajouter `last_contact_type` à crm_contacts (email, phone, meeting)
    - Ajouter `last_contact_date` à crm_opportunities
    - Ajouter `email_count` à crm_contacts
    - Ajouter `email_count` à crm_opportunities

  3. Sécurité
    - Enable RLS sur crm_emails
    - Policies pour permettre aux utilisateurs de voir et créer leurs emails
*/

-- Créer la table crm_emails
CREATE TABLE IF NOT EXISTS crm_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  contact_id uuid REFERENCES crm_contacts(id) ON DELETE SET NULL,
  opportunity_id uuid REFERENCES crm_opportunities(id) ON DELETE SET NULL,
  subject text NOT NULL,
  from_email text NOT NULL,
  to_email text NOT NULL,
  cc_email text,
  bcc_email text,
  body text NOT NULL,
  html_body text,
  direction text NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'received', 'draft', 'failed')),
  sent_at timestamptz,
  received_at timestamptz,
  attachments jsonb DEFAULT '[]'::jsonb,
  message_id text UNIQUE,
  thread_id text,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Ajouter des colonnes aux tables existantes
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'crm_contacts' AND column_name = 'last_contact_date'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN last_contact_date timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'crm_contacts' AND column_name = 'last_contact_type'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN last_contact_type text CHECK (last_contact_type IN ('email', 'phone', 'meeting', 'other'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'crm_contacts' AND column_name = 'email_count'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN email_count integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'crm_opportunities' AND column_name = 'last_contact_date'
  ) THEN
    ALTER TABLE crm_opportunities ADD COLUMN last_contact_date timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'crm_opportunities' AND column_name = 'email_count'
  ) THEN
    ALTER TABLE crm_opportunities ADD COLUMN email_count integer DEFAULT 0;
  END IF;
END $$;

-- Créer des index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_crm_emails_company_id ON crm_emails(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_emails_contact_id ON crm_emails(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_emails_opportunity_id ON crm_emails(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_crm_emails_created_at ON crm_emails(created_at);
CREATE INDEX IF NOT EXISTS idx_crm_emails_direction ON crm_emails(direction);
CREATE INDEX IF NOT EXISTS idx_crm_emails_status ON crm_emails(status);

-- Enable RLS
ALTER TABLE crm_emails ENABLE ROW LEVEL SECURITY;

-- Policies pour crm_emails
CREATE POLICY "Users can view company emails"
  ON crm_emails FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = crm_emails.company_id
    )
  );

CREATE POLICY "Users can create company emails"
  ON crm_emails FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = crm_emails.company_id
    )
  );

CREATE POLICY "Users can update company emails"
  ON crm_emails FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = crm_emails.company_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = crm_emails.company_id
    )
  );

CREATE POLICY "Users can delete company emails"
  ON crm_emails FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = crm_emails.company_id
    )
  );

-- Fonction pour mettre à jour automatiquement last_contact_date et email_count
CREATE OR REPLACE FUNCTION update_crm_contact_from_email()
RETURNS TRIGGER AS $$
BEGIN
  -- Mettre à jour le contact si l'email est lié à un contact
  IF NEW.contact_id IS NOT NULL THEN
    UPDATE crm_contacts
    SET 
      last_contact_date = COALESCE(NEW.sent_at, NEW.received_at, NEW.created_at),
      last_contact_type = 'email',
      email_count = email_count + 1,
      updated_at = now()
    WHERE id = NEW.contact_id;
  END IF;

  -- Mettre à jour l'opportunité si l'email est lié à une opportunité
  IF NEW.opportunity_id IS NOT NULL THEN
    UPDATE crm_opportunities
    SET 
      last_contact_date = COALESCE(NEW.sent_at, NEW.received_at, NEW.created_at),
      email_count = email_count + 1,
      updated_at = now()
    WHERE id = NEW.opportunity_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour automatiquement les contacts et opportunités
DROP TRIGGER IF EXISTS trigger_update_crm_from_email ON crm_emails;
CREATE TRIGGER trigger_update_crm_from_email
  AFTER INSERT ON crm_emails
  FOR EACH ROW
  EXECUTE FUNCTION update_crm_contact_from_email();