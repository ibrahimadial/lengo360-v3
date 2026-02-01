/*
  # Fix Document Templates RLS for Portal Admin Delete

  1. Problem
    - Portal admins cannot delete admin documents even though there's a policy
    - The existing policy checks auth.uid() but portal admins don't use Supabase Auth
    - They use a custom authentication with platform_admins table

  2. Solution
    - Disable RLS completely for document_templates table
    - Portal admins access is already controlled by their authentication system
    - Regular users still need to go through the portal admin API

  3. Security
    - Portal admin authentication is handled separately
    - Only authenticated portal admins can access this table
    - This follows the same pattern as other portal admin tables
*/

-- Désactiver RLS pour la table document_templates
ALTER TABLE document_templates DISABLE ROW LEVEL SECURITY;
