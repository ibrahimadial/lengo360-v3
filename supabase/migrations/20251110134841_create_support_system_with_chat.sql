/*
  # Create Support System with Internal Chat

  1. New Tables
    - `ticket_messages`
      - `id` (uuid, primary key)
      - `ticket_id` (uuid, foreign key to support_tickets)
      - `sender_id` (uuid, foreign key to profiles)
      - `sender_type` (text) - 'user' or 'admin'
      - `message` (text)
      - `attachments` (jsonb) - array of file URLs
      - `is_internal` (boolean) - true for internal notes between admins
      - `created_at` (timestamptz)
      
    - `admin_chat_rooms`
      - `id` (uuid, primary key)
      - `name` (text)
      - `description` (text)
      - `type` (text) - 'direct' or 'group'
      - `created_by` (uuid, foreign key to platform_admins)
      - `created_at` (timestamptz)
      
    - `admin_chat_members`
      - `id` (uuid, primary key)
      - `room_id` (uuid, foreign key to admin_chat_rooms)
      - `admin_id` (uuid, foreign key to platform_admins)
      - `joined_at` (timestamptz)
      - `last_read_at` (timestamptz)
      
    - `admin_chat_messages`
      - `id` (uuid, primary key)
      - `room_id` (uuid, foreign key to admin_chat_rooms)
      - `sender_id` (uuid, foreign key to platform_admins)
      - `message` (text)
      - `attachments` (jsonb)
      - `created_at` (timestamptz)
      - `edited_at` (timestamptz)
      - `deleted_at` (timestamptz)
      
    - `ticket_attachments`
      - `id` (uuid, primary key)
      - `ticket_id` (uuid, foreign key to support_tickets)
      - `file_name` (text)
      - `file_url` (text)
      - `file_size` (integer)
      - `file_type` (text)
      - `uploaded_by` (uuid)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all new tables
    - Add policies for users to access their ticket messages
    - Add policies for platform admins to manage all tickets and internal chat
*/

-- Create ticket_messages table
CREATE TABLE IF NOT EXISTS ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  sender_type text NOT NULL CHECK (sender_type IN ('user', 'admin')),
  message text NOT NULL,
  attachments jsonb DEFAULT '[]'::jsonb,
  is_internal boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create ticket_attachments table
CREATE TABLE IF NOT EXISTS ticket_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size integer,
  file_type text,
  uploaded_by uuid NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create admin_chat_rooms table
CREATE TABLE IF NOT EXISTS admin_chat_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  type text NOT NULL CHECK (type IN ('direct', 'group')) DEFAULT 'group',
  created_by uuid REFERENCES platform_admins(id),
  created_at timestamptz DEFAULT now()
);

-- Create admin_chat_members table
CREATE TABLE IF NOT EXISTS admin_chat_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES admin_chat_rooms(id) ON DELETE CASCADE,
  admin_id uuid NOT NULL REFERENCES platform_admins(id) ON DELETE CASCADE,
  joined_at timestamptz DEFAULT now(),
  last_read_at timestamptz DEFAULT now(),
  UNIQUE(room_id, admin_id)
);

-- Create admin_chat_messages table
CREATE TABLE IF NOT EXISTS admin_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES admin_chat_rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES platform_admins(id) ON DELETE CASCADE,
  message text NOT NULL,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  edited_at timestamptz,
  deleted_at timestamptz
);

-- Enable RLS
ALTER TABLE ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ticket_messages
CREATE POLICY "Users can view messages from their tickets"
  ON ticket_messages FOR SELECT
  TO authenticated
  USING (
    ticket_id IN (
      SELECT id FROM support_tickets 
      WHERE user_id = auth.uid()
    )
    AND is_internal = false
  );

CREATE POLICY "Platform admins can view all ticket messages"
  ON ticket_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Users can create messages on their tickets"
  ON ticket_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    ticket_id IN (
      SELECT id FROM support_tickets 
      WHERE user_id = auth.uid()
    )
    AND sender_type = 'user'
    AND is_internal = false
  );

CREATE POLICY "Platform admins can create ticket messages"
  ON ticket_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- RLS Policies for ticket_attachments
CREATE POLICY "Users can view attachments from their tickets"
  ON ticket_attachments FOR SELECT
  TO authenticated
  USING (
    ticket_id IN (
      SELECT id FROM support_tickets 
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can view all ticket attachments"
  ON ticket_attachments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Platform admins can create ticket attachments"
  ON ticket_attachments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- RLS Policies for admin_chat_rooms
CREATE POLICY "Platform admins can view chat rooms they're members of"
  ON admin_chat_rooms FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins pa
      JOIN admin_chat_members acm ON acm.admin_id = pa.id
      WHERE pa.user_id = auth.uid()
      AND pa.is_active = true
      AND acm.room_id = admin_chat_rooms.id
    )
  );

CREATE POLICY "Platform admins can create chat rooms"
  ON admin_chat_rooms FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Platform admins can update their created chat rooms"
  ON admin_chat_rooms FOR UPDATE
  TO authenticated
  USING (
    created_by IN (
      SELECT id FROM platform_admins
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

-- RLS Policies for admin_chat_members
CREATE POLICY "Platform admins can view chat members"
  ON admin_chat_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins pa
      WHERE pa.user_id = auth.uid()
      AND pa.is_active = true
    )
  );

CREATE POLICY "Platform admins can add chat members"
  ON admin_chat_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

CREATE POLICY "Platform admins can update their own membership"
  ON admin_chat_members FOR UPDATE
  TO authenticated
  USING (
    admin_id IN (
      SELECT id FROM platform_admins
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

CREATE POLICY "Platform admins can leave chat rooms"
  ON admin_chat_members FOR DELETE
  TO authenticated
  USING (
    admin_id IN (
      SELECT id FROM platform_admins
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

-- RLS Policies for admin_chat_messages
CREATE POLICY "Platform admins can view messages from their chat rooms"
  ON admin_chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins pa
      JOIN admin_chat_members acm ON acm.admin_id = pa.id
      WHERE pa.user_id = auth.uid()
      AND pa.is_active = true
      AND acm.room_id = admin_chat_messages.room_id
    )
    AND deleted_at IS NULL
  );

CREATE POLICY "Platform admins can create messages in their chat rooms"
  ON admin_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins pa
      JOIN admin_chat_members acm ON acm.admin_id = pa.id
      WHERE pa.user_id = auth.uid()
      AND pa.is_active = true
      AND acm.room_id = admin_chat_messages.room_id
    )
  );

CREATE POLICY "Platform admins can update their own messages"
  ON admin_chat_messages FOR UPDATE
  TO authenticated
  USING (
    sender_id IN (
      SELECT id FROM platform_admins
      WHERE user_id = auth.uid()
      AND is_active = true
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket_id ON ticket_messages(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_messages_created_at ON ticket_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_attachments_ticket_id ON ticket_attachments(ticket_id);
CREATE INDEX IF NOT EXISTS idx_admin_chat_members_room_id ON admin_chat_members(room_id);
CREATE INDEX IF NOT EXISTS idx_admin_chat_members_admin_id ON admin_chat_members(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_chat_messages_room_id ON admin_chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_admin_chat_messages_created_at ON admin_chat_messages(created_at DESC);

-- Enable realtime for chat messages
ALTER PUBLICATION supabase_realtime ADD TABLE admin_chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE ticket_messages;
