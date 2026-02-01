/*
  # Disable RLS on private_events for Portal Admin Access
  
  1. Changes
    - Remove all RLS policies from private_events
    - Disable RLS on private_events table
    - Portal admins access via edge functions with credentials auth
    - Regular app users don't need direct access to this table
  
  2. Security
    - Access controlled via portal-admin edge functions
    - Portal login uses separate credential system
    - No direct database access from client app
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Users can view active private events" ON private_events;
DROP POLICY IF EXISTS "Portal admins can view all private events" ON private_events;
DROP POLICY IF EXISTS "Portal admins can insert private events" ON private_events;
DROP POLICY IF EXISTS "Portal admins can update private events" ON private_events;
DROP POLICY IF EXISTS "Portal admins can delete private events" ON private_events;

-- Disable RLS (portal access is via edge functions with service role)
ALTER TABLE private_events DISABLE ROW LEVEL SECURITY;
