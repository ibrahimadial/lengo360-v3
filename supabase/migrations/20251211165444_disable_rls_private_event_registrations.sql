/*
  # Disable RLS on private_event_registrations for Portal Admin Access
  
  1. Changes
    - Remove all RLS policies from private_event_registrations
    - Disable RLS on private_event_registrations table
  
  2. Security
    - Access controlled via portal-admin edge functions
    - Managed by portal admins only
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Portal admins can manage registrations" ON private_event_registrations;
DROP POLICY IF EXISTS "Portal admins can view all registrations" ON private_event_registrations;
DROP POLICY IF EXISTS "Portal admins can insert registrations" ON private_event_registrations;
DROP POLICY IF EXISTS "Portal admins can update registrations" ON private_event_registrations;
DROP POLICY IF EXISTS "Portal admins can delete registrations" ON private_event_registrations;

-- Disable RLS
ALTER TABLE private_event_registrations DISABLE ROW LEVEL SECURITY;
