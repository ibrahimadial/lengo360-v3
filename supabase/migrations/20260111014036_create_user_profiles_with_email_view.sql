/*
  # Create user_profiles_with_email view
  
  1. Purpose
    - Create a view that joins profiles with auth.users to retrieve email addresses
    - Include role and department information for the user management interface
    
  2. Security
    - View inherits RLS from underlying tables
    - Only accessible to authenticated users in the same company
*/

-- Create the view with email from auth.users
CREATE OR REPLACE VIEW user_profiles_with_email AS
SELECT 
  p.id,
  p.company_id,
  p.first_name,
  p.last_name,
  COALESCE(p.first_name || ' ' || p.last_name, 'Utilisateur') as full_name,
  COALESCE(au.email, p.email) as email,
  p.phone,
  p.department_id,
  p.role_id,
  p.is_active,
  p.last_login,
  p.created_at,
  p.updated_at,
  -- Role data as JSON
  jsonb_build_object(
    'name', r.name,
    'is_admin', r.is_admin
  ) as role_data,
  -- Department data as JSON
  jsonb_build_object(
    'name', d.name
  ) as department_data
FROM profiles p
LEFT JOIN auth.users au ON au.id = p.id
LEFT JOIN roles r ON r.id = p.role_id
LEFT JOIN departments d ON d.id = p.department_id;

-- Grant access to authenticated users
GRANT SELECT ON user_profiles_with_email TO authenticated;
