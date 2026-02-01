/*
  # Create Chat and Messaging Tables

  1. New Tables
    - `admin_chat_rooms`
      - Platform admin chat rooms
      - `id` (uuid, primary key)
      - `name` (text)
      - `type` (text)
      
    - `admin_chat_messages`
      - Messages in admin chat rooms
      - `id` (uuid, primary key)
      - `room_id` (uuid, references admin_chat_rooms)
      - `sender_id` (uuid)
      - `message` (text)
      
    - `admin_chat_members`
      - Members of admin chat rooms
      - `id` (uuid, primary key)
      - `room_id` (uuid, references admin_chat_rooms)
      - `admin_id` (uuid)
      
    - `company_chat_rooms`
      - Company internal chat rooms
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text)
      
    - `company_chat_messages`
      - Messages in company chat rooms
      - `id` (uuid, primary key)
      - `room_id` (uuid, references company_chat_rooms)
      - `sender_id` (uuid)
      - `message` (text)
      
    - `conversations`
      - General conversations/threads
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `subject` (text)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for appropriate access
*/

-- Admin Chat Rooms
CREATE TABLE IF NOT EXISTS admin_chat_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text DEFAULT 'general',
  description text,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES platform_admins(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE admin_chat_rooms ENABLE ROW LEVEL SECURITY;

-- Admin Chat Messages
CREATE TABLE IF NOT EXISTS admin_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES admin_chat_rooms(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES platform_admins(id),
  message text NOT NULL,
  attachments jsonb,
  is_system_message boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE admin_chat_messages ENABLE ROW LEVEL SECURITY;

-- Admin Chat Members
CREATE TABLE IF NOT EXISTS admin_chat_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES admin_chat_rooms(id) ON DELETE CASCADE,
  admin_id uuid REFERENCES platform_admins(id) ON DELETE CASCADE,
  role text DEFAULT 'member',
  last_read_at timestamptz,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(room_id, admin_id)
);

ALTER TABLE admin_chat_members ENABLE ROW LEVEL SECURITY;

-- Company Chat Rooms
CREATE TABLE IF NOT EXISTS company_chat_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text DEFAULT 'general',
  description text,
  is_private boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE company_chat_rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view chat rooms"
  ON company_chat_rooms FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can create chat rooms"
  ON company_chat_rooms FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Company Chat Messages
CREATE TABLE IF NOT EXISTS company_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES company_chat_rooms(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES auth.users(id),
  message text NOT NULL,
  attachments jsonb,
  is_edited boolean DEFAULT false,
  edited_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE company_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view chat messages"
  ON company_chat_messages FOR SELECT
  TO authenticated
  USING (
    room_id IN (
      SELECT id FROM company_chat_rooms 
      WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Company members can send chat messages"
  ON company_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    room_id IN (
      SELECT id FROM company_chat_rooms 
      WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Conversations
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  subject text,
  type text DEFAULT 'general',
  status text DEFAULT 'active',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view conversations"
  ON conversations FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can create conversations"
  ON conversations FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_admin_chat_messages_room ON admin_chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_admin_chat_members_room ON admin_chat_members(room_id);
CREATE INDEX IF NOT EXISTS idx_company_chat_rooms_company ON company_chat_rooms(company_id);
CREATE INDEX IF NOT EXISTS idx_company_chat_messages_room ON company_chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_conversations_company ON conversations(company_id);