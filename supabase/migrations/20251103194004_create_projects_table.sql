/*
  # Create Projects Table

  1. New Tables
    - `projects`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `name` (text) - Project name
      - `description` (text) - Project description
      - `status` (text) - planning/in_progress/on_hold/completed/cancelled
      - `priority` (text) - low/medium/high/urgent
      - `start_date` (date) - Project start date
      - `end_date` (date) - Project end date
      - `budget` (numeric) - Project budget
      - `spent` (numeric) - Amount spent
      - `progress` (numeric) - Progress percentage (0-100)
      - `customer_id` (uuid, foreign key to customers) - Client if external project
      - `manager_id` (uuid, foreign key to auth.users) - Project manager
      - `team_members` (uuid[]) - Array of user IDs
      - `tags` (text[]) - Project tags
      - `color` (text) - Color code for calendar display
      - `notes` (text) - Additional notes
      - `created_by` (uuid, foreign key to auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on projects table
    - Add policies for authenticated users to access projects from their company
*/

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  name text NOT NULL,
  description text,
  status text DEFAULT 'planning' CHECK (status IN ('planning', 'in_progress', 'on_hold', 'completed', 'cancelled')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  start_date date,
  end_date date,
  budget numeric DEFAULT 0,
  spent numeric DEFAULT 0,
  progress numeric DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  customer_id uuid REFERENCES customers(id),
  manager_id uuid REFERENCES auth.users(id),
  team_members uuid[],
  tags text[],
  color text DEFAULT '#3B82F6',
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view projects from their company"
  ON projects FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert projects for their company"
  ON projects FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update projects from their company"
  ON projects FOR UPDATE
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

CREATE POLICY "Users can delete projects from their company"
  ON projects FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
