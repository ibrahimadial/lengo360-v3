/*
  # Create Tasks Table (TODO List)

  1. New Tables
    - `tasks`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `project_id` (uuid, foreign key to projects) - Optional project link
      - `title` (text) - Task title
      - `description` (text) - Task description
      - `status` (text) - todo/in_progress/completed/cancelled
      - `priority` (text) - low/medium/high/urgent
      - `due_date` (date) - Due date
      - `assigned_to` (uuid, foreign key to auth.users) - Assigned user
      - `assignee_name` (text) - Name of assigned user for display
      - `tags` (text[]) - Task tags
      - `checklist` (jsonb) - Subtasks checklist
      - `attachments` (jsonb) - File attachments info
      - `completed_at` (timestamptz) - Completion timestamp
      - `created_by` (uuid, foreign key to auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on tasks table
    - Add policies for authenticated users to access tasks from their company
*/

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  status text DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed', 'cancelled')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_date date,
  assigned_to uuid REFERENCES auth.users(id),
  assignee_name text,
  tags text[],
  checklist jsonb DEFAULT '[]'::jsonb,
  attachments jsonb DEFAULT '[]'::jsonb,
  completed_at timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view tasks from their company"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert tasks for their company"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update tasks from their company"
  ON tasks FOR UPDATE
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

CREATE POLICY "Users can delete tasks from their company"
  ON tasks FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
