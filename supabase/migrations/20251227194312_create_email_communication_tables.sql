/*
  # Create Email and Communication Tables

  1. New Tables
    - `email_settings`
      - Company-specific email configuration
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `smtp_host` (text)
      - `smtp_port` (integer)
      - `smtp_user` (text)
      - `smtp_password` (text)
      - `from_email` (text)
      - `from_name` (text)
      
    - `email_templates`
      - Reusable email templates
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text)
      - `subject` (text)
      - `body_html` (text)
      - `variables` (jsonb)
      
    - `crm_emails`
      - CRM email history
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `contact_id` (uuid, references crm_contacts)
      - `subject` (text)
      - `body` (text)
      - `sent_at` (timestamptz)
      - `status` (text)
      
    - `crm_integration_settings`
      - CRM integration configuration
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `integration_type` (text)
      - `settings` (jsonb)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for company access
*/

-- Email Settings
CREATE TABLE IF NOT EXISTS email_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  smtp_host text,
  smtp_port integer DEFAULT 587,
  smtp_user text,
  smtp_password text,
  smtp_secure boolean DEFAULT true,
  from_email text NOT NULL,
  from_name text,
  reply_to_email text,
  provider text DEFAULT 'smtp',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id)
);

ALTER TABLE email_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view email settings"
  ON email_settings FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company admins can manage email settings"
  ON email_settings FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Email Templates
CREATE TABLE IF NOT EXISTS email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  subject text NOT NULL,
  body_html text NOT NULL,
  body_text text,
  variables jsonb DEFAULT '[]'::jsonb,
  category text,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view email templates"
  ON email_templates FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage email templates"
  ON email_templates FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- CRM Emails
CREATE TABLE IF NOT EXISTS crm_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  contact_id uuid REFERENCES crm_contacts(id) ON DELETE CASCADE,
  subject text NOT NULL,
  body text NOT NULL,
  from_email text NOT NULL,
  to_email text NOT NULL,
  cc_emails text[],
  bcc_emails text[],
  status text DEFAULT 'sent',
  sent_by uuid REFERENCES auth.users(id),
  sent_at timestamptz DEFAULT now(),
  opened_at timestamptz,
  clicked_at timestamptz,
  error_message text,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE crm_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view CRM emails"
  ON crm_emails FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can send CRM emails"
  ON crm_emails FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- CRM Integration Settings
CREATE TABLE IF NOT EXISTS crm_integration_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  integration_type text NOT NULL,
  is_enabled boolean DEFAULT false,
  settings jsonb DEFAULT '{}'::jsonb,
  api_key text,
  webhook_url text,
  sync_frequency text DEFAULT 'manual',
  last_sync_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, integration_type)
);

ALTER TABLE crm_integration_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company admins can manage CRM integrations"
  ON crm_integration_settings FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_email_settings_company ON email_settings(company_id);
CREATE INDEX IF NOT EXISTS idx_email_templates_company ON email_templates(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_emails_company ON crm_emails(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_emails_contact ON crm_emails(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_integration_company ON crm_integration_settings(company_id);