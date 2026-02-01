/*
  # Create Private Event Registrations Table
  
  1. New Tables
    - `private_event_registrations`
      - Stores user registrations for private events
      - Links users/companies to events
      - Tracks registration status and timestamps
  
  2. Security
    - Enable RLS on table
    - Users can view their own registrations
    - Users can register/unregister from events
*/

-- Create private_event_registrations table
CREATE TABLE IF NOT EXISTS private_event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES private_events(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'cancelled', 'attended')),
  registered_at timestamptz DEFAULT now(),
  cancelled_at timestamptz,
  UNIQUE(event_id, user_id)
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_event_registrations_event ON private_event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_user ON private_event_registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_company ON private_event_registrations(company_id);

-- Enable RLS
ALTER TABLE private_event_registrations ENABLE ROW LEVEL SECURITY;

-- Users can view their own registrations
CREATE POLICY "Users can view own registrations"
  ON private_event_registrations FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can register for events
CREATE POLICY "Users can register for events"
  ON private_event_registrations FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Users can update their own registrations (cancel)
CREATE POLICY "Users can update own registrations"
  ON private_event_registrations FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Users can delete their own registrations
CREATE POLICY "Users can delete own registrations"
  ON private_event_registrations FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
