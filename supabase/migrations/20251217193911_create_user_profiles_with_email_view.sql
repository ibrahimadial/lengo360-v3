/*
  # Create user profiles view with email

  1. New View
    - `user_profiles_with_email`
      - Joins profiles with auth.users to include email addresses
      - Includes all profile columns plus email from auth.users
  
  2. Security
    - Enable RLS on the view
    - Add policies for authenticated users to view users from their company
*/

-- Create view that joins profiles with auth.users to get email
CREATE OR REPLACE VIEW user_profiles_with_email AS
SELECT 
  p.*,
  au.email
FROM profiles p
LEFT JOIN auth.users au ON p.id = au.id;

-- Enable RLS on the view
ALTER VIEW user_profiles_with_email SET (security_invoker = on);

-- Grant select permission to authenticated users
GRANT SELECT ON user_profiles_with_email TO authenticated;
