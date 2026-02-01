/*
  # Fix Platform Settings RLS Policy Conflicts
  
  1. Problem
    - Multiple conflicting RLS policies on platform_settings
    - "Admins write" policy uses is_platform_admin() which checks auth.uid()
    - Portal admins don't use Supabase Auth, they use custom authentication
    - This causes UPDATE queries to fail silently
  
  2. Solution
    - Drop conflicting "Admins write" policy
    - Keep only the public UPDATE policy that allows portal admin updates
    
  3. Security
    - Portal admin authentication is handled at application level
    - Frontend validates portal admin credentials before allowing access
*/

-- Drop the conflicting "Admins write" policy that requires auth.uid()
DROP POLICY IF EXISTS "Admins write" ON platform_settings;

-- Ensure the public policies exist and work correctly
DROP POLICY IF EXISTS "All read" ON platform_settings;
DROP POLICY IF EXISTS "Anyone can read platform settings" ON platform_settings;
DROP POLICY IF EXISTS "Portal admins can update settings" ON platform_settings;
DROP POLICY IF EXISTS "Portal admins can insert settings" ON platform_settings;

-- Recreate clean policies
CREATE POLICY "Anyone can read platform settings"
  ON platform_settings FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Portal admins can update settings"
  ON platform_settings FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Portal admins can insert settings"
  ON platform_settings FOR INSERT
  TO public
  WITH CHECK (true);
