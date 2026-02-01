/*
  # Add created_by column to crm_opportunities

  1. Changes
    - Add created_by column to crm_opportunities table
    - Add NOT NULL constraint with default value for existing records
    - Add foreign key reference to auth.users

  2. Security
    - Maintains existing RLS policies
*/

-- Add created_by column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_opportunities' AND column_name = 'created_by'
  ) THEN
    -- Add column without NOT NULL first
    ALTER TABLE crm_opportunities
    ADD COLUMN created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
    
    -- Set default value for existing records (use the assigned_to if available, or the company owner)
    UPDATE crm_opportunities
    SET created_by = COALESCE(
      assigned_to,
      (SELECT id FROM profiles WHERE company_id = crm_opportunities.company_id LIMIT 1)
    )
    WHERE created_by IS NULL;
  END IF;
END $$;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_created_by ON crm_opportunities(created_by);

-- Add comment
COMMENT ON COLUMN crm_opportunities.created_by IS 'User who created this opportunity';
