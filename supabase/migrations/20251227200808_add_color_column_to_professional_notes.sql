/*
  # Add color column to professional_notes table

  1. Changes
    - Add `color` column to `professional_notes` table
    - Set default value to 'yellow' to match the application default
    - Update existing records to have 'yellow' as color
*/

-- Add color column with default value
ALTER TABLE professional_notes
ADD COLUMN IF NOT EXISTS color text DEFAULT 'yellow';

-- Update existing records to have default color
UPDATE professional_notes
SET color = 'yellow'
WHERE color IS NULL;
