/*
  # Fix projects status constraint

  1. Changes
    - Update status check constraint to include all valid status values
    - Allow: 'draft', 'planning', 'active', 'in_progress', 'on_hold', 'completed', 'cancelled'
    - Update default value from 'planning' to 'draft'

  2. Notes
    - The UI uses both 'active' and 'in_progress' values
    - 'draft' is used as the initial state for new projects
*/

-- Drop existing constraint
ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_status_check;

-- Add updated constraint with all valid status values
ALTER TABLE projects ADD CONSTRAINT projects_status_check 
  CHECK (status = ANY (ARRAY[
    'draft'::text, 
    'planning'::text, 
    'active'::text, 
    'in_progress'::text, 
    'on_hold'::text, 
    'completed'::text, 
    'cancelled'::text
  ]));

-- Update default value to 'draft'
ALTER TABLE projects ALTER COLUMN status SET DEFAULT 'draft';
