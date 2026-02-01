/*
  # Create Contact Messages System

  1. New Tables
    - `contact_messages`
      - `id` (uuid, primary key)
      - `name` (text) - Sender's name
      - `email` (text) - Sender's email
      - `phone` (text, nullable) - Sender's phone
      - `subject` (text) - Message subject
      - `message` (text) - Message content
      - `country` (text) - Selected country (guinea/morocco)
      - `status` (text) - Message status (new, read, replied, archived)
      - `priority` (text) - Priority level (low, medium, high, urgent)
      - `assigned_to` (uuid, nullable) - Platform admin assigned to handle this message
      - `notes` (text, nullable) - Internal notes from admin
      - `replied_at` (timestamptz, nullable) - When admin replied
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Disable RLS for portal admins to access all messages
    - Create policies for reading and updating messages
*/

-- Create contact messages table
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

-- Enable RLS
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

-- Disable RLS for service role (edge functions)
CREATE POLICY "Service role can insert contact messages"
  ON contact_messages
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Portal admins can view all messages
CREATE POLICY "Portal admins can view all contact messages"
  ON contact_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Portal admins can update messages
CREATE POLICY "Portal admins can update contact messages"
  ON contact_messages
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Portal admins can delete messages
CREATE POLICY "Portal admins can delete contact messages"
  ON contact_messages
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_contact_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER contact_messages_updated_at
  BEFORE UPDATE ON contact_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_contact_messages_updated_at();

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON contact_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_assigned_to ON contact_messages(assigned_to);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE contact_messages;
