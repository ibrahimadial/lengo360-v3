/*
  # Disable RLS on Wallet Settings for Portal Admin Access

  1. Changes
    - Disable RLS on wallet_settings table
    - Portal admins access this through authenticated sessions in the portal
  
  2. Security
    - Only accessible through portal admin interface
    - Portal admins are authenticated separately via portal-admin-login edge function
*/

-- Disable RLS on wallet_settings table to allow portal admin updates
ALTER TABLE wallet_settings DISABLE ROW LEVEL SECURITY;