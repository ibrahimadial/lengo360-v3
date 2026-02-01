/*
  # Fix Workplace Posts Insert Policy - Remove Recursion

  1. Changes
    - Drop the problematic "Team members can create posts" policy that causes recursion
    - Keep only the company-based policy for creating posts
    - Update SELECT policy to use company_id instead of checking team members

  2. Security
    - Users can only create posts in their own company
    - Users can only view posts in their own company
*/

-- Drop the problematic policy that checks workplace_team_members
DROP POLICY IF EXISTS "Team members can create posts" ON workplace_posts;
DROP POLICY IF EXISTS "Users can view posts in their channels" ON workplace_posts;

-- The "Users can create posts in their company" policy is already correct
-- The "Users can view posts in their company" policy is already correct

-- No additional policies needed, as the existing company-based policies are sufficient