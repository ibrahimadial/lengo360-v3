/*
  # Fix Workplace Team Members RLS Policies - Remove Infinite Recursion

  1. Changes
    - Drop all existing RLS policies on workplace_team_members that cause recursion
    - Create new non-recursive policies using company_id checks
    - Ensure users can only access team members within their company

  2. Security
    - Maintain proper access control
    - Prevent infinite recursion in policy evaluation
*/

-- Drop all existing policies that cause recursion
DROP POLICY IF EXISTS "Authenticated users can view team members" ON workplace_team_members;
DROP POLICY IF EXISTS "Authenticated users can add team members" ON workplace_team_members;
DROP POLICY IF EXISTS "Authenticated users can update team members" ON workplace_team_members;
DROP POLICY IF EXISTS "Authenticated users can remove team members" ON workplace_team_members;
DROP POLICY IF EXISTS "Team members can view membership" ON workplace_team_members;
DROP POLICY IF EXISTS "Users can view team members of their teams" ON workplace_team_members;
DROP POLICY IF EXISTS "Team admins can update member roles" ON workplace_team_members;
DROP POLICY IF EXISTS "Users can leave teams" ON workplace_team_members;

-- Create new non-recursive policies
CREATE POLICY "Users can view team members in their company"
  ON workplace_team_members FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT id FROM workplace_teams 
      WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Users can add team members in their company"
  ON workplace_team_members FOR INSERT
  TO authenticated
  WITH CHECK (
    team_id IN (
      SELECT id FROM workplace_teams 
      WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Users can update team members in their company"
  ON workplace_team_members FOR UPDATE
  TO authenticated
  USING (
    team_id IN (
      SELECT id FROM workplace_teams 
      WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    team_id IN (
      SELECT id FROM workplace_teams 
      WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Users can remove team members from their company"
  ON workplace_team_members FOR DELETE
  TO authenticated
  USING (
    team_id IN (
      SELECT id FROM workplace_teams 
      WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );