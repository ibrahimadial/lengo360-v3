/*
  # Fix user_profiles_with_email view to handle NULL values correctly

  ## Problem
  The view returns JSON objects like {name: null} instead of NULL
  This causes the UI to display null instead of "N/A" for missing departments/roles

  ## Solution
  Use CASE WHEN to return NULL when the joined table has no data
  This makes the UI fallback values work correctly
*/

-- Drop existing view
DROP VIEW IF EXISTS user_profiles_with_email;

-- Recreate with proper NULL handling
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
  -- Role data as JSON (NULL if no role)
  CASE 
    WHEN r.id IS NOT NULL THEN jsonb_build_object(
      'name', r.name,
      'is_admin', r.is_admin
    )
    ELSE NULL
  END as role_data,
  -- Department data as JSON (NULL if no department)
  CASE 
    WHEN d.id IS NOT NULL THEN jsonb_build_object(
      'name', d.name
    )
    ELSE NULL
  END as department_data
FROM profiles p
LEFT JOIN auth.users au ON au.id = p.id
LEFT JOIN roles r ON r.id = p.role_id
LEFT JOIN departments d ON d.id = p.department_id;

-- Grant access to authenticated users
GRANT SELECT ON user_profiles_with_email TO authenticated;

COMMENT ON VIEW user_profiles_with_email IS 'View that combines profiles with auth.users emails and includes role/department data. Returns NULL for missing relations instead of empty objects.';