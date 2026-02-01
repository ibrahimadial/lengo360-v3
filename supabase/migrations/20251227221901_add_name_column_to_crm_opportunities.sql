/*
  # Add name column to crm_opportunities

  1. Changes
    - Check if 'name' column exists, if not add it
    - If 'title' exists and 'name' doesn't, copy data from title to name
    - Add NOT NULL constraint to name column

  2. Notes
    - Ensures backward compatibility with frontend code using 'name' field
*/

-- Add name column if it doesn't exist
DO $$
BEGIN
  -- Check if name column exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_opportunities' AND column_name = 'name'
  ) THEN
    -- Check if title column exists
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'crm_opportunities' AND column_name = 'title'
    ) THEN
      -- Add name column and copy data from title
      ALTER TABLE crm_opportunities ADD COLUMN name text;
      UPDATE crm_opportunities SET name = title WHERE title IS NOT NULL;
      ALTER TABLE crm_opportunities ALTER COLUMN name SET NOT NULL;
    ELSE
      -- Just add name column
      ALTER TABLE crm_opportunities ADD COLUMN name text NOT NULL DEFAULT '';
    END IF;
  END IF;
END $$;

-- Add index for better performance on name searches
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_name ON crm_opportunities(name);

-- Add comment
COMMENT ON COLUMN crm_opportunities.name IS 'Name of the opportunity';
