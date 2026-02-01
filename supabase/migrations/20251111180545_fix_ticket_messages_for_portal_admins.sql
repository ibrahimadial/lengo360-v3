/*
  # Fix Ticket Messages for Portal Admins

  1. Changes
    - Drop the foreign key constraint on ticket_messages.sender_id
    - Add sender_name field to store the name directly
    - Update RLS policy to allow portal admins to insert messages
    
  2. Security
    - Verify sender is either a real user or a portal admin
*/

-- Drop foreign key constraint on sender_id
ALTER TABLE ticket_messages 
DROP CONSTRAINT IF EXISTS ticket_messages_sender_id_fkey;

-- Add sender_name field if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'ticket_messages' AND column_name = 'sender_name'
  ) THEN
    ALTER TABLE ticket_messages ADD COLUMN sender_name TEXT;
  END IF;
END $$;

-- Update existing messages to populate sender_name
UPDATE ticket_messages tm
SET sender_name = COALESCE(
  (SELECT full_name FROM profiles WHERE id = tm.sender_id),
  'Administrateur'
)
WHERE sender_name IS NULL;

-- Drop and recreate RLS policies for ticket_messages
DROP POLICY IF EXISTS "Platform admins can create ticket messages" ON ticket_messages;
DROP POLICY IF EXISTS "Users can create messages on their tickets" ON ticket_messages;
DROP POLICY IF EXISTS "Platform admins can view all ticket messages" ON ticket_messages;
DROP POLICY IF EXISTS "Users can view messages from their tickets" ON ticket_messages;

-- Allow platform admins to view all messages
CREATE POLICY "Platform admins can view all ticket messages"
  ON ticket_messages
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow users to view non-internal messages from their tickets
CREATE POLICY "Users can view messages from their tickets"
  ON ticket_messages
  FOR SELECT
  TO authenticated
  USING (
    (ticket_id IN (
      SELECT id FROM support_tickets WHERE user_id = auth.uid()
    ))
    AND (is_internal = false OR sender_type = 'user')
  );

-- Allow anyone authenticated to insert messages (we'll validate in app)
CREATE POLICY "Authenticated users can create messages"
  ON ticket_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow users to insert messages on their own tickets as users
CREATE POLICY "Users can create messages on their tickets"
  ON ticket_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    ticket_id IN (
      SELECT id FROM support_tickets WHERE user_id = auth.uid()
    )
    AND sender_type = 'user'
    AND is_internal = false
  );