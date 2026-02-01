/*
  # Add Missing Columns to Projects Table

  1. Changes
    - Add `budget` (numeric) - Project budget
    - Add `spent` (numeric) - Amount spent
    - Add `priority` (text) - low/medium/high/urgent
    - Add `start_date` (date) - Project start date
    - Add `end_date` (date) - Project end date
    - Add `customer_id` (uuid) - Client reference
    - Add `manager_id` (uuid) - Project manager
    - Add `team_members` (uuid[]) - Team members array
    - Add `tags` (text[]) - Project tags
    - Add `color` (text) - Color for calendar
    - Add `notes` (text) - Additional notes

  2. Notes
    - Uses IF NOT EXISTS checks to prevent errors
    - Sets appropriate default values
    - Maintains existing data integrity
*/

-- Add budget column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'budget'
  ) THEN
    ALTER TABLE projects ADD COLUMN budget numeric DEFAULT 0;
  END IF;
END $$;

-- Add spent column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'spent'
  ) THEN
    ALTER TABLE projects ADD COLUMN spent numeric DEFAULT 0;
  END IF;
END $$;

-- Add priority column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'priority'
  ) THEN
    ALTER TABLE projects ADD COLUMN priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent'));
  END IF;
END $$;

-- Add start_date column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'start_date'
  ) THEN
    ALTER TABLE projects ADD COLUMN start_date date;
  END IF;
END $$;

-- Add end_date column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'end_date'
  ) THEN
    ALTER TABLE projects ADD COLUMN end_date date;
  END IF;
END $$;

-- Add customer_id column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE projects ADD COLUMN customer_id uuid REFERENCES customers(id);
  END IF;
END $$;

-- Add manager_id column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'manager_id'
  ) THEN
    ALTER TABLE projects ADD COLUMN manager_id uuid REFERENCES auth.users(id);
  END IF;
END $$;

-- Add team_members column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'team_members'
  ) THEN
    ALTER TABLE projects ADD COLUMN team_members uuid[];
  END IF;
END $$;

-- Add tags column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'tags'
  ) THEN
    ALTER TABLE projects ADD COLUMN tags text[];
  END IF;
END $$;

-- Add color column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'color'
  ) THEN
    ALTER TABLE projects ADD COLUMN color text DEFAULT '#3B82F6';
  END IF;
END $$;

-- Add notes column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'notes'
  ) THEN
    ALTER TABLE projects ADD COLUMN notes text;
  END IF;
END $$;