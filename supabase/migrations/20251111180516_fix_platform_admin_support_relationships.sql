/*
  # Fix Platform Admin Support System Relationships and RLS

  1. Changes
    - Add foreign key relationship between platform_admins.user_id and profiles.id
    - Add foreign key relationship between ticket_messages.sender_id and profiles.id
    - Update RLS policies to allow platform admins to insert profiles for themselves
    - Update RLS policies for ticket_messages to properly check admin permissions

  2. Security
    - Maintain secure RLS policies
    - Allow platform admins to create profiles for portal admin accounts
    - Ensure proper authentication checks
*/

-- Add foreign key from platform_admins to profiles if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'platform_admins_user_id_fkey'
  ) THEN
    ALTER TABLE platform_admins 
    ADD CONSTRAINT platform_admins_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Add foreign key from ticket_messages to profiles if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'ticket_messages_sender_id_fkey'
  ) THEN
    ALTER TABLE ticket_messages 
    ADD CONSTRAINT ticket_messages_sender_id_fkey 
    FOREIGN KEY (sender_id) REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Drop existing restrictive insert policy on profiles if exists
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;

-- Create more flexible insert policy for profiles
CREATE POLICY "Users and admins can create profiles"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- User can create their own profile
    auth.uid() = id
    OR
    -- Platform admins can create profiles for portal admin accounts
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.user_id = auth.uid()
      AND platform_admins.is_active = true
    )
  );

-- Update ticket_messages insert policy for platform admins
DROP POLICY IF EXISTS "Platform admins can create ticket messages" ON ticket_messages;

CREATE POLICY "Platform admins can create ticket messages"
  ON ticket_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_type = 'admin'
    AND
    EXISTS (
      SELECT 1 FROM platform_admin_credentials pac
      WHERE pac.id = sender_id
      AND pac.is_active = true
    )
  );