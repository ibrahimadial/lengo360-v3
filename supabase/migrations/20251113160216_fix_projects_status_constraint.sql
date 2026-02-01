/*
  # Fix Projects Status Constraint

  1. Changes
    - Update the status check constraint to accept the correct values
    - Align with the application's expected status values: planning, in_progress, on_hold, completed, cancelled

  2. Notes
    - Drops the existing constraint
    - Adds the updated constraint with correct values
*/

-- Drop the existing status constraint
ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_status_check;

-- Add the updated constraint with correct status values
ALTER TABLE projects ADD CONSTRAINT projects_status_check 
  CHECK (status IN ('draft', 'planning', 'active', 'in_progress', 'on_hold', 'completed', 'cancelled'));