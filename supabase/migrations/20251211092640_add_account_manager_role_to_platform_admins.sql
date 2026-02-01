/*
  # Add Account Manager Role to Platform Admins

  1. Changes
    - Update CHECK constraint on platform_admin_credentials.role to include 'account_manager'
    - Add fields specific to account managers: phone, photo_url, availability, bio
    - Migrate existing data from account_manager_profile to platform_admin_credentials

  2. Notes
    - Account managers will be visible in VIP Support section for Nimba Verified companies
    - All account manager data is now managed through the Users section in portal
    - The account_manager_profile table becomes deprecated
*/

-- Drop existing constraint
ALTER TABLE platform_admin_credentials DROP CONSTRAINT IF EXISTS platform_admin_credentials_role_check;

-- Add new constraint with account_manager role
ALTER TABLE platform_admin_credentials ADD CONSTRAINT platform_admin_credentials_role_check 
  CHECK (role IN ('super_admin', 'admin', 'support', 'finance', 'account_manager'));

-- Add account manager specific fields
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_admin_credentials' AND column_name = 'phone'
  ) THEN
    ALTER TABLE platform_admin_credentials ADD COLUMN phone text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_admin_credentials' AND column_name = 'photo_url'
  ) THEN
    ALTER TABLE platform_admin_credentials ADD COLUMN photo_url text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_admin_credentials' AND column_name = 'availability'
  ) THEN
    ALTER TABLE platform_admin_credentials ADD COLUMN availability text DEFAULT 'Disponible';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_admin_credentials' AND column_name = 'bio'
  ) THEN
    ALTER TABLE platform_admin_credentials ADD COLUMN bio text DEFAULT '';
  END IF;
END $$;

-- Migrate existing account manager from account_manager_profile
INSERT INTO platform_admin_credentials (
  username,
  password_hash,
  email,
  full_name,
  role,
  phone,
  photo_url,
  availability,
  bio,
  permissions,
  is_active
)
SELECT 
  LOWER(REPLACE(name, ' ', '.')),
  '$2a$10$defaultPasswordHash.ChangeMe',
  email,
  name,
  'account_manager',
  phone,
  photo_url,
  availability,
  bio,
  '["vip_support"]'::jsonb,
  COALESCE(is_active, true)
FROM account_manager_profile
WHERE is_active = true
ON CONFLICT (email) DO UPDATE
SET
  role = 'account_manager',
  phone = EXCLUDED.phone,
  photo_url = EXCLUDED.photo_url,
  availability = EXCLUDED.availability,
  bio = EXCLUDED.bio;