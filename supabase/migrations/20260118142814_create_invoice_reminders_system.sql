/*
  # Système de Relance de Factures Impayées

  1. Nouvelles Tables
    - `invoice_reminder_settings`
      - Configuration des relances par entreprise
      - Délais de relance (1ère, 2e, 3e relance)
      - Templates d'emails et SMS
      - Activation email/SMS
      - Relances automatiques ou manuelles uniquement
    
    - `invoice_reminders`
      - Historique des relances envoyées
      - Type (email/sms)
      - Niveau de relance (1, 2, 3)
      - Statut d'envoi
      - Contenu envoyé

  2. Sécurité
    - RLS activé sur toutes les tables
    - Accès limité aux utilisateurs de l'entreprise

  3. Fonctionnalités
    - Configuration des délais et templates
    - Envoi manuel et automatique
    - Historique complet des relances
*/

-- Table de configuration des relances par entreprise
CREATE TABLE IF NOT EXISTS invoice_reminder_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  
  -- Activation des relances
  email_reminders_enabled boolean DEFAULT true,
  sms_reminders_enabled boolean DEFAULT false,
  auto_reminders_enabled boolean DEFAULT false,
  
  -- Délais de relance (en jours après échéance)
  first_reminder_days integer DEFAULT 7,
  second_reminder_days integer DEFAULT 15,
  third_reminder_days integer DEFAULT 30,
  
  -- Templates Email
  email_subject_template text DEFAULT 'Rappel - Facture {invoice_number} en attente de paiement',
  email_body_template text DEFAULT 'Bonjour {customer_name},

Nous vous rappelons que la facture {invoice_number} d''un montant de {amount} {currency} est en attente de paiement depuis {days_overdue} jours.

Date d''échéance : {due_date}
Montant dû : {amount} {currency}

Pour régler cette facture, veuillez cliquer sur le lien suivant :
{payment_link}

Cordialement,
{company_name}',
  
  -- Template SMS
  sms_template text DEFAULT 'Rappel {company_name}: Facture {invoice_number} de {amount} {currency} impayée depuis {days_overdue}j. Paiement: {payment_link}',
  
  -- Options
  send_to_customer_email boolean DEFAULT true,
  send_to_customer_mobile boolean DEFAULT true,
  cc_company_email boolean DEFAULT false,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table d'historique des relances
CREATE TABLE IF NOT EXISTS invoice_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  
  -- Informations de la relance
  reminder_level integer NOT NULL CHECK (reminder_level IN (1, 2, 3)),
  reminder_type text NOT NULL CHECK (reminder_type IN ('email', 'sms')),
  is_manual boolean DEFAULT false,
  
  -- Destinataire
  recipient_email text,
  recipient_phone text,
  
  -- Contenu envoyé
  subject text,
  body text,
  
  -- Statut
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'bounced')),
  error_message text,
  
  -- Métadonnées
  sent_by uuid REFERENCES profiles(id),
  sent_at timestamptz,
  
  created_at timestamptz DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_invoice_reminder_settings_company 
  ON invoice_reminder_settings(company_id);

CREATE INDEX IF NOT EXISTS idx_invoice_reminders_company 
  ON invoice_reminders(company_id);

CREATE INDEX IF NOT EXISTS idx_invoice_reminders_invoice 
  ON invoice_reminders(invoice_id);

CREATE INDEX IF NOT EXISTS idx_invoice_reminders_status 
  ON invoice_reminders(status);

-- RLS Policies
ALTER TABLE invoice_reminder_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_reminders ENABLE ROW LEVEL SECURITY;

-- Policies pour invoice_reminder_settings
CREATE POLICY "Users can view own company reminder settings"
  ON invoice_reminder_settings FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own company reminder settings"
  ON invoice_reminder_settings FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company reminder settings"
  ON invoice_reminder_settings FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Policies pour invoice_reminders
CREATE POLICY "Users can view own company reminders"
  ON invoice_reminders FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own company reminders"
  ON invoice_reminders FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Fonction pour obtenir les factures à relancer
CREATE OR REPLACE FUNCTION get_invoices_for_reminder(
  p_company_id uuid,
  p_reminder_level integer
)
RETURNS TABLE (
  invoice_id uuid,
  invoice_number text,
  customer_name text,
  customer_email text,
  customer_mobile text,
  amount numeric,
  currency text,
  due_date date,
  days_overdue integer,
  last_reminder_level integer
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    i.id,
    i.invoice_number,
    c.company_name,
    c.email,
    c.mobile,
    i.total_amount,
    i.currency,
    i.due_date,
    EXTRACT(DAY FROM (CURRENT_DATE - i.due_date))::integer,
    COALESCE(MAX(ir.reminder_level), 0)
  FROM invoices i
  JOIN customers c ON i.customer_id = c.id
  LEFT JOIN invoice_reminders ir ON i.id = ir.invoice_id AND ir.status = 'sent'
  WHERE i.company_id = p_company_id
    AND i.status IN ('sent', 'overdue')
    AND i.payment_status IN ('pending', 'partial')
    AND i.due_date < CURRENT_DATE
  GROUP BY i.id, i.invoice_number, c.company_name, c.email, c.mobile, 
           i.total_amount, i.currency, i.due_date
  HAVING COALESCE(MAX(ir.reminder_level), 0) < p_reminder_level;
END;
$$;

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_invoice_reminder_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER invoice_reminder_settings_updated_at
  BEFORE UPDATE ON invoice_reminder_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_invoice_reminder_settings_updated_at();