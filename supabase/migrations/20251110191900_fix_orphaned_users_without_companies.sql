/*
  # Fix users without companies

  1. Changes
    - Create function to detect and fix users without companies
    - Add trigger to prevent users from being left without companies
    - Fix existing orphaned users

  2. Security
    - Function runs with SECURITY DEFINER to bypass RLS
*/

-- Function to check and create company for orphaned users
CREATE OR REPLACE FUNCTION fix_orphaned_user_companies()
RETURNS void
SECURITY DEFINER
AS $$
DECLARE
  orphaned_user RECORD;
  new_company_id uuid;
BEGIN
  -- Find users without companies
  FOR orphaned_user IN 
    SELECT 
      p.id,
      p.full_name,
      au.email,
      au.created_at
    FROM profiles p
    INNER JOIN auth.users au ON p.id = au.id
    WHERE p.company_id IS NULL
  LOOP
    -- Create a company for this user
    INSERT INTO companies (
      name,
      email,
      phone,
      business_type
    ) VALUES (
      COALESCE(orphaned_user.full_name || '''s Company', 'New Company'),
      orphaned_user.email,
      '+224000000000',
      'both'
    )
    RETURNING id INTO new_company_id;

    -- Update the profile with the new company
    UPDATE profiles
    SET company_id = new_company_id
    WHERE id = orphaned_user.id;

    -- Log the fix
    INSERT INTO platform_activity_logs (
      company_id,
      action,
      details,
      ip_address
    ) VALUES (
      new_company_id,
      'company_created',
      jsonb_build_object(
        'note', 'Auto-created for orphaned user',
        'user_name', orphaned_user.full_name,
        'email', orphaned_user.email
      ),
      NULL
    );

    RAISE NOTICE 'Fixed orphaned user: % with new company: %', orphaned_user.email, new_company_id;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Run the fix for existing orphaned users
SELECT fix_orphaned_user_companies();

-- Function to auto-create company when profile is created without one
CREATE OR REPLACE FUNCTION auto_create_company_for_new_profile()
RETURNS TRIGGER
SECURITY DEFINER
AS $$
DECLARE
  user_email text;
  new_company_id uuid;
BEGIN
  -- Only proceed if company_id is NULL
  IF NEW.company_id IS NULL THEN
    -- Get user email from auth.users
    SELECT email INTO user_email
    FROM auth.users
    WHERE id = NEW.id;

    -- Create a default company
    INSERT INTO companies (
      name,
      email,
      phone,
      business_type
    ) VALUES (
      COALESCE(NEW.full_name || '''s Company', 'New Company'),
      user_email,
      COALESCE(NEW.phone, '+224000000000'),
      'both'
    )
    RETURNING id INTO new_company_id;

    -- Update the profile
    NEW.company_id := new_company_id;

    -- Log the creation
    INSERT INTO platform_activity_logs (
      company_id,
      action,
      details,
      ip_address
    ) VALUES (
      new_company_id,
      'company_created',
      jsonb_build_object(
        'note', 'Auto-created during profile creation',
        'user_name', NEW.full_name,
        'email', user_email
      ),
      NULL
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-create companies for new profiles
DROP TRIGGER IF EXISTS auto_create_company_trigger ON profiles;
CREATE TRIGGER auto_create_company_trigger
  BEFORE INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_company_for_new_profile();
