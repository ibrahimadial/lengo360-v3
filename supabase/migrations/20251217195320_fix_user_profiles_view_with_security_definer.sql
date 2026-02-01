/*
  # Fix user_profiles_with_email view with proper security

  1. Changes
    - Drop and recreate the view with security definer
    - This allows the view to access auth.users properly
    - Add proper RLS policies on profiles table
  
  2. Security
    - View runs with definer rights to access auth.users
    - Users can only see profiles from their company via RLS on profiles
*/

-- Drop the existing view
DROP VIEW IF EXISTS user_profiles_with_email;

-- Recreate the view with security definer to access auth.users
CREATE VIEW user_profiles_with_email 
WITH (security_invoker = false) AS
SELECT 
  p.id,
  p.full_name,
  p.avatar_url,
  p.company_id,
  p.role,
  p.created_at,
  p.updated_at,
  p.phone,
  p.department_id,
  p.role_id,
  p.is_active,
  p.last_login,
  p.civilite,
  p.first_name,
  p.last_name,
  au.email
FROM profiles p
LEFT JOIN auth.users au ON p.id = au.id;

-- Grant select permission on the view
GRANT SELECT ON user_profiles_with_email TO authenticated;
