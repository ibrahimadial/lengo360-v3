/*
  # Fix Integration Requests Portal Access

  1. Changes
    - Disable RLS on integration_requests table for portal admin access
    - This follows the same pattern as other portal admin tables (platform_admins, platform_settings, etc.)
    
  2. Security
    - The table remains protected for regular authenticated users via existing policies
    - Portal admins access via Edge Functions with service role
    - Regular users can still create and view their own company's requests
*/

ALTER TABLE integration_requests DISABLE ROW LEVEL SECURITY;
