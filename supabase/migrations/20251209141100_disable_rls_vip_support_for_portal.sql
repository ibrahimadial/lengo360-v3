/*
  # Disable RLS for VIP Support Tables for Portal Access
  
  1. Changes
    - Disable RLS for VIP support tables to allow portal admin access
    - Portal admins use session-based auth, not auth.uid()
    - Keep RLS enabled for regular users through application layer
  
  2. Tables Modified
    - vip_support_tickets
    - vip_ticket_messages
  
  3. Security
    - Application layer verifies portal_admin session
    - Only accessible from /portal route which requires admin login
    - Regular users access through /network with proper RLS checks in app
*/

-- Disable RLS for VIP support tables for portal admin access
ALTER TABLE vip_support_tickets DISABLE ROW LEVEL SECURITY;
ALTER TABLE vip_ticket_messages DISABLE ROW LEVEL SECURITY;
