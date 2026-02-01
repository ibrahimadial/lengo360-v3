/*
  # Fix Profile Update Trigger Cache Issue

  1. Changes
    - Drop and recreate sync_employee_company_to_profile trigger
    - This will refresh the schema cache and fix the is_super_admin error
  
  2. Notes
    - The column is correctly named is_superadmin (not is_super_admin)
    - Recreating the trigger will clear any cached schema issues
*/

-- Drop the existing trigger
DROP TRIGGER IF EXISTS sync_employee_company_trigger ON profiles;

-- Drop and recreate the function to clear cache
DROP FUNCTION IF EXISTS sync_employee_company_to_profile();

-- Recreate the function
CREATE OR REPLACE FUNCTION sync_employee_company_to_profile()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.employee_id IS NOT NULL THEN
    UPDATE profiles
    SET company_id = (
      SELECT company_id 
      FROM employees 
      WHERE id = NEW.employee_id
    )
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
CREATE TRIGGER sync_employee_company_trigger
  AFTER INSERT OR UPDATE OF employee_id ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_employee_company_to_profile();