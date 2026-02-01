/*
  # Add unique constraint to workplace_teams

  ## Purpose
  Prevent duplicate team names within the same company

  ## Changes
  - Add unique constraint on (company_id, name) to prevent duplicates

  ## Security
  - Ensures data integrity
  - Prevents duplicate teams from being created
*/

-- Add unique constraint to prevent duplicate team names per company
ALTER TABLE workplace_teams
  DROP CONSTRAINT IF EXISTS workplace_teams_company_name_unique;

ALTER TABLE workplace_teams
  ADD CONSTRAINT workplace_teams_company_name_unique
  UNIQUE (company_id, name);
