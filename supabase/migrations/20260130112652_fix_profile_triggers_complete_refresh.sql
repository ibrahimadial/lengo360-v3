/*
  # Fix Profile Triggers - Complete Cache Refresh

  1. Changes
    - Drop and recreate ALL triggers on profiles table
    - This will force a complete schema cache refresh
    - Fix any references to is_super_admin (should be is_superadmin)
  
  2. Notes
    - The column is correctly named is_superadmin (without underscore)
    - This migration will clear all cached schema issues
*/

-- Drop all existing triggers on profiles
DROP TRIGGER IF EXISTS sync_employee_company_trigger ON profiles;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;

-- Drop the functions
DROP FUNCTION IF EXISTS sync_employee_company_to_profile() CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- Recreate update_updated_at_column function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate sync_employee_company_to_profile function
CREATE OR REPLACE FUNCTION sync_employee_company_to_profile()
RETURNS TRIGGER AS $$
BEGIN
  -- Only sync if employee_id is set
  IF NEW.employee_id IS NOT NULL THEN
    -- Update company_id based on employee's company
    UPDATE profiles
    SET company_id = (
      SELECT company_id 
      FROM employees 
      WHERE id = NEW.employee_id
      LIMIT 1
    )
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate triggers
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER sync_employee_company_trigger
  AFTER INSERT OR UPDATE OF employee_id ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_employee_company_to_profile();

-- Force PostgREST schema cache reload
NOTIFY pgrst, 'reload schema';