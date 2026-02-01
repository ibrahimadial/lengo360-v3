/*
  # Create Company-Admin Chat System

  1. New Tables
    - `company_chat_rooms`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `admin_id` (uuid, foreign key to platform_admins) - Admin assigned to this chat
      - `status` (text) - 'active' or 'closed'
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      
    - `company_chat_messages`
      - `id` (uuid, primary key)
      - `room_id` (uuid, foreign key to company_chat_rooms)
      - `sender_id` (uuid) - Can be user_id or admin_id
      - `sender_type` (text) - 'company' or 'admin'
      - `message` (text)
      - `attachments` (jsonb)
      - `is_read` (boolean)
      - `created_at` (timestamptz)

  2. Update admin_chat tables for internal team communication
    - Rename and keep existing structure for admin-only communication

  3. Security
    - Enable RLS on all tables
    - Company users can only see their company chat
    - Admins can see all company chats
    - Real-time subscriptions enabled
*/

-- Create company_chat_rooms table
CREATE TABLE IF NOT EXISTS company_chat_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  admin_id uuid REFERENCES platform_admins(id),
  status text NOT NULL CHECK (status IN ('active', 'closed')) DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id)
);

-- Create company_chat_messages table
CREATE TABLE IF NOT EXISTS company_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES company_chat_rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  sender_type text NOT NULL CHECK (sender_type IN ('company', 'admin')),
  message text NOT NULL,
  attachments jsonb DEFAULT '[]'::jsonb,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE company_chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for company_chat_rooms
CREATE POLICY "Companies can view their own chat room"
  ON company_chat_rooms FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can view all company chat rooms"
  ON company_chat_rooms FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Companies can create their chat room"
  ON company_chat_rooms FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can create company chat rooms"
  ON company_chat_rooms FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Platform admins can update company chat rooms"
  ON company_chat_rooms FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- RLS Policies for company_chat_messages
CREATE POLICY "Companies can view messages from their chat room"
  ON company_chat_messages FOR SELECT
  TO authenticated
  USING (
    room_id IN (
      SELECT id FROM company_chat_rooms
      WHERE company_id IN (
        SELECT company_id FROM profiles
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Platform admins can view all company chat messages"
  ON company_chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Companies can create messages in their chat room"
  ON company_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    room_id IN (
      SELECT id FROM company_chat_rooms
      WHERE company_id IN (
        SELECT company_id FROM profiles
        WHERE id = auth.uid()
      )
    )
    AND sender_type = 'company'
  );

CREATE POLICY "Platform admins can create messages in company chats"
  ON company_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Platform admins can update message read status"
  ON company_chat_messages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_company_chat_rooms_company_id ON company_chat_rooms(company_id);
CREATE INDEX IF NOT EXISTS idx_company_chat_rooms_admin_id ON company_chat_rooms(admin_id);
CREATE INDEX IF NOT EXISTS idx_company_chat_messages_room_id ON company_chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_company_chat_messages_created_at ON company_chat_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_company_chat_messages_is_read ON company_chat_messages(is_read);

-- Enable realtime for company chat messages
ALTER PUBLICATION supabase_realtime ADD TABLE company_chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE company_chat_rooms;
