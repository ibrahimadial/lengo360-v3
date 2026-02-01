/*
  # Add created_by column to quotes table

  1. Changes
    - Add `created_by` column to quotes table
    - References profiles table (not auth.users) for consistency with other tables

  2. Purpose
    - Track which user created each quote
    - Fix error: "Could not find the 'created_by' column of 'quotes' in the schema cache"
*/

-- Add created_by column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE quotes ADD COLUMN created_by uuid REFERENCES profiles(id);
  END IF;
END $$;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_quotes_created_by ON quotes(created_by);
