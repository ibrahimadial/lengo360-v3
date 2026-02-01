/*
  # Fix Missing Columns and Functions

  1. Missing Columns in profiles
    - `role_id` (uuid, foreign key to roles)
    - `force_password_change` (boolean, default false)

  2. Missing Columns in customers
    - `third_party_nature` (text)
    - `status` (text, default 'prospect')

  3. Missing RPC Functions
    - `has_platform_elastic_email` (checks if platform has Elastic Email configured)

  4. Security
    - Add appropriate indexes for performance
*/

-- Add missing columns to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'role_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN role_id uuid REFERENCES roles(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_profiles_role_id ON profiles(role_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'force_password_change'
  ) THEN
    ALTER TABLE profiles ADD COLUMN force_password_change boolean DEFAULT false;
  END IF;
END $$;

-- Add missing columns to customers
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'third_party_nature'
  ) THEN
    ALTER TABLE customers ADD COLUMN third_party_nature text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customers' AND column_name = 'status'
  ) THEN
    ALTER TABLE customers ADD COLUMN status text DEFAULT 'prospect';
  END IF;
END $$;

-- Add constraint for customer status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'customers_status_check'
  ) THEN
    ALTER TABLE customers ADD CONSTRAINT customers_status_check 
    CHECK (status IN ('prospect', 'client', 'inactive', 'archived'));
  END IF;
END $$;

-- Create has_platform_elastic_email function
CREATE OR REPLACE FUNCTION has_platform_elastic_email()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM platform_settings 
    WHERE email_provider = 'elastic_email' 
    AND elastic_email_api_key IS NOT NULL 
    AND elastic_email_api_key != ''
  );
END;
$$;

-- Grant execute permission to authenticated and anon users
GRANT EXECUTE ON FUNCTION has_platform_elastic_email() TO authenticated;
GRANT EXECUTE ON FUNCTION has_platform_elastic_email() TO anon;
