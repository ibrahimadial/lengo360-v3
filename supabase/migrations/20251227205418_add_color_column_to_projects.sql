/*
  # Add color column to projects table

  1. Changes
    - Add color column to store project color for visual identification
    - Default value is blue (#3B82F6)

  2. Notes
    - This column is used in the UI to color-code projects in calendars and lists
    - The color is stored as a hex code (e.g., #3B82F6)
*/

-- Add color column to projects table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'projects' 
    AND column_name = 'color'
  ) THEN
    ALTER TABLE projects ADD COLUMN color text DEFAULT '#3B82F6';
  END IF;
END $$;
