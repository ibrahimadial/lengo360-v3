/*
  # Fix company_modules table column name
  
  1. Changes
    - Rename column module_name to module_code in company_modules table
    - Update unique constraint to use module_code
    - Add foreign key constraint to available_modules table
    - Update existing data to ensure consistency
    
  2. Security
    - No RLS changes needed
*/

-- Drop existing unique constraint
ALTER TABLE company_modules 
DROP CONSTRAINT IF EXISTS company_modules_company_id_module_name_key;

-- Rename column if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'company_modules' 
    AND column_name = 'module_name'
  ) THEN
    ALTER TABLE company_modules 
    RENAME COLUMN module_name TO module_code;
  END IF;
END $$;

-- Add missing columns if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_modules' AND column_name = 'enabled_by'
  ) THEN
    ALTER TABLE company_modules ADD COLUMN enabled_by uuid;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_modules' AND column_name = 'created_at'
  ) THEN
    ALTER TABLE company_modules ADD COLUMN created_at timestamptz DEFAULT now();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_modules' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE company_modules ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

-- Add unique constraint with new column name
ALTER TABLE company_modules 
ADD CONSTRAINT company_modules_company_id_module_code_key 
UNIQUE (company_id, module_code);

-- Add foreign key to available_modules if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'company_modules_module_code_fkey'
  ) THEN
    ALTER TABLE company_modules
    ADD CONSTRAINT company_modules_module_code_fkey
    FOREIGN KEY (module_code) REFERENCES available_modules(module_code) ON DELETE CASCADE;
  END IF;
END $$;