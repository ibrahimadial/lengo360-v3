/*
  # Disable RLS for tips_advice service role access

  1. Changes
    - Allow service role full access to tips_advice
    - Keep RLS enabled but add bypass for service role operations
    - Maintain public read access for published tips

  2. Security
    - Service role can perform all operations (for portal admin management)
    - Regular users can only read published tips
*/

-- Drop all existing admin policies
DROP POLICY IF EXISTS "Portal admins can insert tips" ON tips_advice;
DROP POLICY IF EXISTS "Portal admins can update tips" ON tips_advice;
DROP POLICY IF EXISTS "Portal admins can delete tips" ON tips_advice;

-- Keep the public read policy
-- This already exists: "Anyone can view published tips"

-- Since portal admins use sessionStorage (not auth.users),
-- the service role will handle all admin operations
-- No additional policies needed - service role bypasses RLS
