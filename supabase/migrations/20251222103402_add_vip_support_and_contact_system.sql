/*
  # Add VIP Support and Contact Messages System

  1. New Tables
    - `private_events` - Exclusive events for VIP members
    - `vip_support_tickets` - Support tickets from VIP members
    - `vip_ticket_messages` - Conversation history
    - `portal_notifications` - Notifications for portal admins
    - `contact_messages` - Messages from contact form
    - `card_design_templates` - Business card templates

  2. Security
    - Disable RLS for portal admin access
*/

-- 1. Create private_events table
CREATE TABLE IF NOT EXISTS private_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  type text NOT NULL CHECK (type IN ('webinar', 'networking', 'mentoring', 'workshop')),
  date date NOT NULL,
  time text NOT NULL,
  duration text NOT NULL,
  location text NOT NULL,
  max_participants integer DEFAULT 50,
  speaker text,
  topics jsonb DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_private_events_date ON private_events(date);
CREATE INDEX IF NOT EXISTS idx_private_events_is_active ON private_events(is_active);
ALTER TABLE private_events DISABLE ROW LEVEL SECURITY;

-- 2. Create vip_support_tickets table
CREATE TABLE IF NOT EXISTS vip_support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject text NOT NULL,
  message text NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_vip_tickets_company ON vip_support_tickets(company_id);
CREATE INDEX IF NOT EXISTS idx_vip_tickets_user ON vip_support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_vip_tickets_status ON vip_support_tickets(status);
ALTER TABLE vip_support_tickets DISABLE ROW LEVEL SECURITY;

-- 3. Create vip_ticket_messages table
CREATE TABLE IF NOT EXISTS vip_ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES vip_support_tickets(id) ON DELETE CASCADE,
  sender_type text NOT NULL CHECK (sender_type IN ('user', 'admin')),
  sender_id uuid NOT NULL,
  message text NOT NULL,
  is_admin_message boolean DEFAULT false,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vip_ticket_messages_ticket ON vip_ticket_messages(ticket_id);
ALTER TABLE vip_ticket_messages DISABLE ROW LEVEL SECURITY;

-- 4. Create portal_notifications table
CREATE TABLE IF NOT EXISTS portal_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES platform_admins(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text DEFAULT 'info' CHECK (type IN ('success', 'error', 'warning', 'info')),
  link text,
  is_read boolean DEFAULT false,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_portal_notifications_admin_id ON portal_notifications(admin_id);
CREATE INDEX IF NOT EXISTS idx_portal_notifications_is_read ON portal_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_portal_notifications_created_at ON portal_notifications(created_at DESC);
ALTER TABLE portal_notifications DISABLE ROW LEVEL SECURITY;

-- 5. Create contact_messages table
CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  subject text NOT NULL,
  message text NOT NULL,
  country text DEFAULT 'guinea',
  status text DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  assigned_to uuid REFERENCES platform_admins(id) ON DELETE SET NULL,
  notes text,
  replied_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON contact_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_assigned_to ON contact_messages(assigned_to);
ALTER TABLE contact_messages DISABLE ROW LEVEL SECURITY;

-- 6. Create card_design_templates table
CREATE TABLE IF NOT EXISTS card_design_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  preview_url text,
  design_config jsonb NOT NULL,
  is_active boolean DEFAULT true,
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_card_design_templates_active ON card_design_templates(is_active, display_order);
ALTER TABLE card_design_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active templates"
  ON card_design_templates FOR SELECT
  TO authenticated
  USING (is_active = true);

-- 7. Insert default card templates
INSERT INTO card_design_templates (name, description, design_config, display_order) 
VALUES
('Professionnel Classique', 'Design élégant et sobre, parfait pour les cadres et dirigeants',
  '{"primaryColor": "#1e3a8a", "secondaryColor": "#3b82f6", "textColor": "#ffffff", "backgroundPattern": "gradient", "borderRadius": "medium", "fontStyle": "classic"}'::jsonb, 1),
('Moderne & Dynamique', 'Design contemporain avec des couleurs vives pour startups et créatifs',
  '{"primaryColor": "#0891b2", "secondaryColor": "#06b6d4", "textColor": "#ffffff", "backgroundPattern": "gradient", "borderRadius": "large", "fontStyle": "modern"}'::jsonb, 2),
('Élégant & Luxe', 'Style sophistiqué avec des touches d''or pour les services premium',
  '{"primaryColor": "#1f2937", "secondaryColor": "#d97706", "textColor": "#f3f4f6", "backgroundPattern": "gradient", "borderRadius": "small", "fontStyle": "elegant"}'::jsonb, 3),
('Minimaliste & Clean', 'Design épuré et moderne, idéal pour les architectes et designers',
  '{"primaryColor": "#475569", "secondaryColor": "#cbd5e1", "textColor": "#ffffff", "backgroundPattern": "solid", "borderRadius": "none", "fontStyle": "modern"}'::jsonb, 4)
ON CONFLICT DO NOTHING;

-- 8. Insert sample private events
INSERT INTO private_events (title, description, type, date, time, duration, location, max_participants, speaker, topics) VALUES
('Webinaire: Stratégies de croissance 2025', 'Découvrez les meilleures stratégies pour développer votre entreprise en 2025', 'webinar', '2025-01-15', '14:00', '2h', 'En ligne - Zoom', 100, 'Dr. Mamadou DIALLO', '["Croissance", "Stratégie", "Marketing"]'::jsonb),
('Session de Networking VIP', 'Rencontrez des entrepreneurs à succès et développez votre réseau professionnel', 'networking', '2025-01-22', '18:30', '3h', 'Hôtel Noom - Conakry', 50, NULL, '["Networking", "Partenariats", "B2B"]'::jsonb),
('Mentorat: Gestion Financière', 'Session de mentorat personnalisée sur la gestion financière d''entreprise', 'mentoring', '2025-01-29', '10:00', '1h30', 'Bureau Lengo360', 10, 'Fatoumata BALDE, Expert-Comptable', '["Finance", "Comptabilité", "Gestion"]'::jsonb)
ON CONFLICT DO NOTHING;
