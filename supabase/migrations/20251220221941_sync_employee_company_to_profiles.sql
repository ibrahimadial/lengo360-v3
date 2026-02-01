/*
  # Sync Employee Company to Profiles

  1. Changes
    - Update profiles.company_id for users who have an employee_id
    - Get company_id from employees table
    - Create trigger to auto-sync when employee_id is set
  
  2. Purpose
    - Ensure all employees have their company_id properly set in profiles
    - Enable virtual business cards for employees
*/

-- Update existing profiles with employee_id but no company_id
UPDATE profiles p
SET company_id = e.company_id
FROM employees e
WHERE p.employee_id = e.id 
  AND p.company_id IS NULL;

-- Create function to sync company_id when employee_id is set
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

-- Create trigger to auto-sync company_id when employee_id changes
DROP TRIGGER IF EXISTS sync_employee_company_trigger ON profiles;
CREATE TRIGGER sync_employee_company_trigger
  AFTER INSERT OR UPDATE OF employee_id ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_employee_company_to_profile();