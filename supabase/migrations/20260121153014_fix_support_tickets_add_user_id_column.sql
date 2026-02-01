/*
  # Fix Support Tickets - Add user_id Column

  1. Changes
    - Add user_id column to support_tickets table
    - Populate existing records with created_by value
    - Add NOT NULL constraint after population
    - Add index on user_id for better query performance
    - Create RLS policies for user access

  2. Security
    - Enable RLS on support_tickets
    - Add policies for users to view and manage their own tickets
    - Admins can view all tickets
*/

-- Step 1: Add user_id column (nullable initially)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'support_tickets' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE support_tickets ADD COLUMN user_id uuid REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Step 2: Populate user_id from created_by for existing records
UPDATE support_tickets 
SET user_id = created_by 
WHERE user_id IS NULL AND created_by IS NOT NULL;

-- Step 3: Make user_id NOT NULL
ALTER TABLE support_tickets 
  ALTER COLUMN user_id SET NOT NULL;

-- Step 4: Add index for better performance
CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id 
  ON support_tickets(user_id);

-- Step 5: Add ticket_number if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'support_tickets' AND column_name = 'ticket_number'
  ) THEN
    ALTER TABLE support_tickets ADD COLUMN ticket_number text UNIQUE;
  END IF;
END $$;

-- Step 6: Generate ticket numbers for existing records without one
UPDATE support_tickets 
SET ticket_number = 'TICKET-' || id 
WHERE ticket_number IS NULL;

-- Step 7: Add description column if it doesn't exist (for compatibility)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'support_tickets' AND column_name = 'description'
  ) THEN
    ALTER TABLE support_tickets ADD COLUMN description text;
  END IF;
END $$;

-- Step 8: Copy title to description if description is empty (compatibility)
UPDATE support_tickets 
SET description = title 
WHERE description IS NULL AND title IS NOT NULL;

-- Step 9: Add subject column if it doesn't exist (compatibility with old schema)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'support_tickets' AND column_name = 'subject'
  ) THEN
    ALTER TABLE support_tickets ADD COLUMN subject text;
  END IF;
END $$;

-- Step 10: Copy title to subject if subject is empty
UPDATE support_tickets 
SET subject = title 
WHERE subject IS NULL AND title IS NOT NULL;

-- Step 11: Enable RLS (if not already enabled)
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

-- Step 12: Drop old policies if they exist
DROP POLICY IF EXISTS "Users can view own tickets" ON support_tickets;
DROP POLICY IF EXISTS "Users can create tickets" ON support_tickets;
DROP POLICY IF EXISTS "Users can update own tickets" ON support_tickets;
DROP POLICY IF EXISTS "Admins can view all tickets" ON support_tickets;

-- Step 13: Create RLS policies
CREATE POLICY "Users can view own tickets"
  ON support_tickets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create tickets"
  ON support_tickets FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own tickets"
  ON support_tickets FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Step 14: Add policy for admins to view all tickets
CREATE POLICY "Admins can view all tickets"
  ON support_tickets FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('Administrateur', 'Super Admin')
    )
  );
