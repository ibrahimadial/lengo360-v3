/*
  # Add missing columns to projects table

  1. Changes
    - Add tags column (text array) to store project tags
    - Add notes column (text) to store project notes
    - Add created_by column (uuid) to track who created the project

  2. Notes
    - Tags are stored as a text array for flexible categorization
    - Notes provide additional project context
    - created_by references the profiles table
*/

-- Add tags column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'projects' 
    AND column_name = 'tags'
  ) THEN
    ALTER TABLE projects ADD COLUMN tags text[] DEFAULT '{}';
  END IF;
END $$;

-- Add notes column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'projects' 
    AND column_name = 'notes'
  ) THEN
    ALTER TABLE projects ADD COLUMN notes text;
  END IF;
END $$;

-- Add created_by column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'projects' 
    AND column_name = 'created_by'
  ) THEN
    ALTER TABLE projects ADD COLUMN created_by uuid REFERENCES profiles(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create index on created_by for performance
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE indexname = 'idx_projects_created_by'
  ) THEN
    CREATE INDEX idx_projects_created_by ON projects(created_by);
  END IF;
END $$;
