/*
  # Fix tasks table - Make project_id nullable
  
  1. Changes
    - Make project_id column nullable in tasks table
    - This allows creating tasks without a specific project
    - Useful for standalone tasks or TODO items
  
  2. Notes
    - Existing tasks with project_id will not be affected
    - New tasks can be created without a project_id
*/

-- Make project_id nullable in tasks table
ALTER TABLE tasks 
ALTER COLUMN project_id DROP NOT NULL;
