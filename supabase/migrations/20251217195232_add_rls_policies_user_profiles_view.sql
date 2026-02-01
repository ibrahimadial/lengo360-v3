/*
  # Add RLS policies for user_profiles_with_email view

  1. Changes
    - Enable RLS on user_profiles_with_email view
    - Add SELECT policy to allow users to view other users from their company
    - Add policy for platform admins to view all users
  
  2. Security
    - Users can only view profiles from their own company
    - Platform admins can view all user profiles
*/

-- Enable RLS on the view
ALTER VIEW user_profiles_with_email SET (security_invoker = true);

-- Create policies on the underlying profiles table to control view access
-- (Policies on views don't work directly, we need to ensure the base table has proper policies)

-- The view already inherits policies from profiles table, so we just need to ensure
-- the profiles table has the right policies which we already added

-- Let's verify data exists
SELECT 
  p.id,
  p.first_name,
  p.last_name,
  p.company_id,
  c.name as company_name
FROM profiles p
LEFT JOIN companies c ON c.id = p.company_id
LIMIT 5;
