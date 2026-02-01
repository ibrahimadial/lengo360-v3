/*
  # Create views for accounting tables compatibility

  1. Changes
    - Create `chart_of_accounts` view pointing to `accounting_plan` table
    - Create `journals` view pointing to `accounting_journals` table

  2. Purpose
    - Fix 404 errors when frontend queries `chart_of_accounts` and `journals`
    - Provide compatibility layer between frontend expectations and actual table names
    - Avoid changing all frontend code references
*/

-- Drop views if they already exist
DROP VIEW IF EXISTS chart_of_accounts CASCADE;
DROP VIEW IF EXISTS journals CASCADE;

-- Create chart_of_accounts view pointing to accounting_plan
CREATE OR REPLACE VIEW chart_of_accounts AS
SELECT * FROM accounting_plan;

-- Create journals view pointing to accounting_journals
CREATE OR REPLACE VIEW journals AS
SELECT * FROM accounting_journals;

-- Grant permissions on the views
GRANT SELECT, INSERT, UPDATE, DELETE ON chart_of_accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON journals TO authenticated;

-- Add comments for documentation
COMMENT ON VIEW chart_of_accounts IS 'Compatibility view for accounting_plan table';
COMMENT ON VIEW journals IS 'Compatibility view for accounting_journals table';
