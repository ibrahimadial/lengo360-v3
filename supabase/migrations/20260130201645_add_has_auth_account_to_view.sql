/*
  # Add has_auth_account indicator to user_profiles_with_email view

  1. Changes
    - Add has_auth_account boolean to indicate if user has an auth.users account
    - This allows UI to show "Create account" button only for users without auth accounts

  2. Purpose
    - Distinguish between employees who have auth accounts and those who don't
*/

-- Drop the existing view
DROP VIEW IF EXISTS user_profiles_with_email CASCADE;

-- Recreate the view with has_auth_account indicator
CREATE OR REPLACE VIEW user_profiles_with_email AS
SELECT
  p.id,
  p.company_id,
  p.first_name,
  p.last_name,
  COALESCE(p.first_name || ' ' || p.last_name, 'Utilisateur') AS full_name,
  COALESCE(au.email::varchar, p.email) AS email,
  p.phone,
  p.department_id,
  p.role_id,
  p.is_active,
  p.is_admin,
  p.is_superadmin,
  p.last_login,
  p.created_at,
  p.updated_at,
  (au.id IS NOT NULL) AS has_auth_account,
  jsonb_build_object(
    'name', r.name,
    'is_admin', r.is_admin
  ) AS role_data,
  jsonb_build_object(
    'name', d.name
  ) AS department_data
FROM profiles p
LEFT JOIN auth.users au ON au.id = p.id
LEFT JOIN roles r ON r.id = p.role_id
LEFT JOIN departments d ON d.id = p.department_id;

-- Grant access to authenticated users
GRANT SELECT ON user_profiles_with_email TO authenticated;

-- Force PostgREST schema cache reload
NOTIFY pgrst, 'reload schema';
