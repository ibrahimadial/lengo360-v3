/*
  # Add Manager Title to Companies Table

  1. Changes
    - Add `manager_title` column to `companies` table
    - This field stores the type of company manager (e.g., "Directeur General" or "Gerant")
    - Default value is "Directeur General"
    
  2. Field Details
    - manager_title: Text field for the title of the company manager
    - Allows customization per company profile
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'manager_title'
  ) THEN
    ALTER TABLE companies ADD COLUMN manager_title text DEFAULT 'Directeur General';
  END IF;
END $$;
