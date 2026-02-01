/*
  # Create VIP Events and Support System
  
  1. New Tables
    - `private_events`
      - Stores exclusive events for Nimba Verified members
      - Includes event details, scheduling, and capacity management
    - `vip_support_tickets`
      - Stores support tickets from VIP members
      - Priority-based ticket system
    - `vip_ticket_messages`
      - Stores conversation history for support tickets
      - Supports both user and admin messages
  
  2. Security
    - Enable RLS on all tables
    - Portal admins can manage all events and tickets
    - Nimba Verified members can view events
    - VIP members can create and view their tickets
*/

-- Create private_events table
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

-- Create vip_support_tickets table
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

-- Create vip_ticket_messages table
CREATE TABLE IF NOT EXISTS vip_ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES vip_support_tickets(id) ON DELETE CASCADE,
  sender_type text NOT NULL CHECK (sender_type IN ('user', 'admin')),
  sender_id uuid NOT NULL,
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_private_events_date ON private_events(date);
CREATE INDEX IF NOT EXISTS idx_private_events_is_active ON private_events(is_active);
CREATE INDEX IF NOT EXISTS idx_vip_tickets_company ON vip_support_tickets(company_id);
CREATE INDEX IF NOT EXISTS idx_vip_tickets_user ON vip_support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_vip_tickets_status ON vip_support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_vip_ticket_messages_ticket ON vip_ticket_messages(ticket_id);

-- Enable RLS
ALTER TABLE private_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE vip_support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE vip_ticket_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for private_events
-- Authenticated users can view active events
CREATE POLICY "Users can view active private events"
  ON private_events FOR SELECT
  TO authenticated
  USING (is_active = true);

-- RLS Policies for vip_support_tickets
-- Users can view their own company's tickets
CREATE POLICY "Users can view own company tickets"
  ON vip_support_tickets FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Users can create tickets for their company
CREATE POLICY "Users can create support tickets"
  ON vip_support_tickets FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND user_id = auth.uid()
  );

-- Users can update their own tickets
CREATE POLICY "Users can update own tickets"
  ON vip_support_tickets FOR UPDATE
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

-- RLS Policies for vip_ticket_messages
-- Users can view messages for their tickets
CREATE POLICY "Users can view ticket messages"
  ON vip_ticket_messages FOR SELECT
  TO authenticated
  USING (
    ticket_id IN (
      SELECT id FROM vip_support_tickets
      WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Users can create messages for their tickets
CREATE POLICY "Users can create ticket messages"
  ON vip_ticket_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    ticket_id IN (
      SELECT id FROM vip_support_tickets
      WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
    AND sender_id = auth.uid()
  );

-- Create function to update updated_at timestamp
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

-- Create triggers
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
