/*
  # Create Complete VIP Support System

  1. New Tables
    - `private_events` - Exclusive events for Nimba Verified members
    - `vip_support_tickets` - Support tickets from VIP members
    - `vip_ticket_messages` - Conversation history for support tickets
    - `portal_notifications` - Notifications for portal admins
    - `card_design_templates` - Business card design templates
  
  2. Changes
    - Add `platform_logo_url` to `platform_settings`
  
  3. Security
    - Disable RLS on VIP tables (accessed via service role)
    - Enable RLS on card_design_templates
*/

-- 1. Add platform_logo_url to platform_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'platform_logo_url'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN platform_logo_url text;
  END IF;
END $$;

-- 2. Create private_events table
CREATE TABLE IF NOT EXISTS private_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  type text NOT NULL CHECK (type IN ('webinar', 'networking', 'mentoring', 'workshop')),
  date date NOT NULL,
  time text NOT NULL,
  duration text NOT NULL,
  location text NOT NULL,
  max_participants integer NOT NULL DEFAULT 50,
  speaker text,
  topics jsonb DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_private_events_date ON private_events(date);
CREATE INDEX IF NOT EXISTS idx_private_events_is_active ON private_events(is_active);

ALTER TABLE private_events DISABLE ROW LEVEL SECURITY;

-- 3. Create vip_support_tickets table
CREATE TABLE IF NOT EXISTS vip_support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_vip_tickets_company ON vip_support_tickets(company_id);
CREATE INDEX IF NOT EXISTS idx_vip_tickets_user ON vip_support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_vip_tickets_status ON vip_support_tickets(status);

ALTER TABLE vip_support_tickets DISABLE ROW LEVEL SECURITY;

-- 4. Create vip_ticket_messages table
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

-- 5. Create portal_notifications table
CREATE TABLE IF NOT EXISTS portal_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES platform_admins(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('success', 'error', 'warning', 'info')),
  link text,
  is_read boolean DEFAULT false,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_portal_notifications_admin_id ON portal_notifications(admin_id);
CREATE INDEX IF NOT EXISTS idx_portal_notifications_is_read ON portal_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_portal_notifications_created_at ON portal_notifications(created_at DESC);

ALTER TABLE portal_notifications DISABLE ROW LEVEL SECURITY;

-- 6. Enable realtime for tables
DO $$
BEGIN
  -- vip_support_tickets
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'vip_support_tickets'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE vip_support_tickets;
  END IF;
  
  -- vip_ticket_messages
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'vip_ticket_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE vip_ticket_messages;
  END IF;
  
  -- portal_notifications
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'portal_notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE portal_notifications;
  END IF;
END $$;

-- 7. Create card_design_templates table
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

CREATE INDEX IF NOT EXISTS idx_card_design_templates_active 
  ON card_design_templates(is_active, display_order);

ALTER TABLE card_design_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active templates"
  ON card_design_templates
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- 8. Create platform-assets storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('platform-assets', 'platform-assets', true)
ON CONFLICT (id) DO NOTHING;

-- 9. Insert default card templates
INSERT INTO card_design_templates (name, description, design_config, display_order) 
VALUES
(
  'Professionnel Classique',
  'Design élégant et sobre, parfait pour les cadres et dirigeants',
  '{"primaryColor": "#1e3a8a", "secondaryColor": "#3b82f6", "textColor": "#ffffff", "backgroundPattern": "gradient", "borderRadius": "medium", "fontStyle": "classic"}'::jsonb,
  1
),
(
  'Moderne & Dynamique',
  'Design contemporain avec des couleurs vives pour startups et créatifs',
  '{"primaryColor": "#0891b2", "secondaryColor": "#06b6d4", "textColor": "#ffffff", "backgroundPattern": "gradient", "borderRadius": "large", "fontStyle": "modern"}'::jsonb,
  2
),
(
  'Élégant & Luxe',
  'Style sophistiqué avec des touches d''or pour les services premium',
  '{"primaryColor": "#1f2937", "secondaryColor": "#d97706", "textColor": "#f3f4f6", "backgroundPattern": "gradient", "borderRadius": "small", "fontStyle": "elegant"}'::jsonb,
  3
),
(
  'Minimaliste & Clean',
  'Design épuré et moderne, idéal pour les architectes et designers',
  '{"primaryColor": "#475569", "secondaryColor": "#cbd5e1", "textColor": "#ffffff", "backgroundPattern": "solid", "borderRadius": "none", "fontStyle": "modern"}'::jsonb,
  4
)
ON CONFLICT DO NOTHING;

-- 10. Create triggers for updated_at
CREATE OR REPLACE FUNCTION update_private_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_vip_tickets_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS private_events_updated_at ON private_events;
CREATE TRIGGER private_events_updated_at
  BEFORE UPDATE ON private_events
  FOR EACH ROW
  EXECUTE FUNCTION update_private_events_updated_at();

DROP TRIGGER IF EXISTS vip_tickets_updated_at ON vip_support_tickets;
CREATE TRIGGER vip_tickets_updated_at
  BEFORE UPDATE ON vip_support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION update_vip_tickets_updated_at();
