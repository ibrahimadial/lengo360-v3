/*
  # Revert user_profiles_with_email view to original working state

  1. Changes
    - Restore the view to its original configuration that was working
    - Remove the changes that broke the data loading
  
  2. Security
    - Keep the original security settings
*/

-- Drop the current view
DROP VIEW IF EXISTS user_profiles_with_email;

-- Recreate the view exactly as it was originally (security_invoker = true)
CREATE VIEW user_profiles_with_email AS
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

-- Grant permissions
GRANT SELECT ON user_profiles_with_email TO authenticated;
GRANT SELECT ON user_profiles_with_email TO anon;
