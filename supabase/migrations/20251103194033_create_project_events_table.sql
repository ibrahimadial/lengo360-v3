/*
  # Create Project Events Table (Calendar)

  1. New Tables
    - `project_events`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `project_id` (uuid, foreign key to projects) - Optional project link
      - `title` (text) - Event title
      - `description` (text) - Event description
      - `event_type` (text) - meeting/deadline/milestone/reminder
      - `start_date` (timestamptz) - Event start date/time
      - `end_date` (timestamptz) - Event end date/time
      - `location` (text) - Event location
      - `attendees` (uuid[]) - Array of user IDs
      - `color` (text) - Color for calendar display
      - `all_day` (boolean) - All-day event flag
      - `reminder` (integer) - Reminder minutes before event
      - `notes` (text) - Additional notes
      - `created_by` (uuid, foreign key to auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on project_events table
    - Add policies for authenticated users to access events from their company
*/

CREATE TABLE IF NOT EXISTS project_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  event_type text DEFAULT 'meeting' CHECK (event_type IN ('meeting', 'deadline', 'milestone', 'reminder')),
  start_date timestamptz NOT NULL,
  end_date timestamptz NOT NULL,
  location text,
  attendees uuid[],
  color text DEFAULT '#3B82F6',
  all_day boolean DEFAULT false,
  reminder integer,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE project_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view project events from their company"
  ON project_events FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert project events for their company"
  ON project_events FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update project events from their company"
  ON project_events FOR UPDATE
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

CREATE POLICY "Users can delete project events from their company"
  ON project_events FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
