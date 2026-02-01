/*
  # Fix Workplace Channel Members RLS for HR Management

  1. Changes
    - Add UPDATE policy for workplace_channel_members (required for upsert)
    - Improve INSERT policy to allow HR admins and super admins to manage memberships
    - Improve DELETE policy to allow HR admins and super admins to manage memberships

  2. Security
    - Allow super admins to manage all channel memberships
    - Allow users with HR module edit permission to manage memberships
    - Keep existing policies for channel admins

  3. Notes
    - The upsert operation requires both INSERT and UPDATE policies
    - HR needs to be able to assign employees to channels regardless of who created the channel
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Channel admins can add members" ON workplace_channel_members;
DROP POLICY IF EXISTS "Channel admins can remove members" ON workplace_channel_members;

-- Create improved INSERT policy
CREATE POLICY "HR and admins can add channel members"
  ON workplace_channel_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Super admin can add anyone
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('Super Admin', 'Super Administrateur')
    )
    OR
    -- User with HR module edit permission
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN role_permissions rp ON p.role_id = rp.role_id
      JOIN available_modules am ON rp.module_id = am.id
      WHERE p.id = auth.uid()
      AND am.module_code = 'hr'
      AND rp.can_edit = true
    )
    OR
    -- Channel creator
    EXISTS (
      SELECT 1 FROM workplace_channels
      WHERE workplace_channels.id = workplace_channel_members.channel_id
      AND workplace_channels.created_by = auth.uid()
    )
    OR
    -- Team admin
    EXISTS (
      SELECT 1 FROM workplace_team_members
      JOIN workplace_channels ON workplace_channels.team_id = workplace_team_members.team_id
      WHERE workplace_channels.id = workplace_channel_members.channel_id
      AND workplace_team_members.user_id = auth.uid()
      AND workplace_team_members.role = 'admin'
    )
  );

-- Create UPDATE policy for upsert operations
CREATE POLICY "HR and admins can update channel members"
  ON workplace_channel_members
  FOR UPDATE
  TO authenticated
  USING (
    -- Super admin can update anyone
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('Super Admin', 'Super Administrateur')
    )
    OR
    -- User with HR module edit permission
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN role_permissions rp ON p.role_id = rp.role_id
      JOIN available_modules am ON rp.module_id = am.id
      WHERE p.id = auth.uid()
      AND am.module_code = 'hr'
      AND rp.can_edit = true
    )
    OR
    -- Channel creator
    EXISTS (
      SELECT 1 FROM workplace_channels
      WHERE workplace_channels.id = workplace_channel_members.channel_id
      AND workplace_channels.created_by = auth.uid()
    )
    OR
    -- Team admin
    EXISTS (
      SELECT 1 FROM workplace_team_members
      JOIN workplace_channels ON workplace_channels.team_id = workplace_team_members.team_id
      WHERE workplace_channels.id = workplace_channel_members.channel_id
      AND workplace_team_members.user_id = auth.uid()
      AND workplace_team_members.role = 'admin'
    )
  )
  WITH CHECK (
    -- Same conditions as INSERT
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('Super Admin', 'Super Administrateur')
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN role_permissions rp ON p.role_id = rp.role_id
      JOIN available_modules am ON rp.module_id = am.id
      WHERE p.id = auth.uid()
      AND am.module_code = 'hr'
      AND rp.can_edit = true
    )
    OR
    EXISTS (
      SELECT 1 FROM workplace_channels
      WHERE workplace_channels.id = workplace_channel_members.channel_id
      AND workplace_channels.created_by = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM workplace_team_members
      JOIN workplace_channels ON workplace_channels.team_id = workplace_team_members.team_id
      WHERE workplace_channels.id = workplace_channel_members.channel_id
      AND workplace_team_members.user_id = auth.uid()
      AND workplace_team_members.role = 'admin'
    )
  );

-- Create improved DELETE policy
CREATE POLICY "HR and admins can remove channel members"
  ON workplace_channel_members
  FOR DELETE
  TO authenticated
  USING (
    -- Super admin can remove anyone
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('Super Admin', 'Super Administrateur')
    )
    OR
    -- User with HR module edit permission
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN role_permissions rp ON p.role_id = rp.role_id
      JOIN available_modules am ON rp.module_id = am.id
      WHERE p.id = auth.uid()
      AND am.module_code = 'hr'
      AND rp.can_edit = true
    )
    OR
    -- Channel creator
    EXISTS (
      SELECT 1 FROM workplace_channels
      WHERE workplace_channels.id = workplace_channel_members.channel_id
      AND workplace_channels.created_by = auth.uid()
    )
    OR
    -- Team admin
    EXISTS (
      SELECT 1 FROM workplace_team_members
      JOIN workplace_channels ON workplace_channels.team_id = workplace_team_members.team_id
      WHERE workplace_channels.id = workplace_channel_members.channel_id
      AND workplace_team_members.user_id = auth.uid()
      AND workplace_team_members.role = 'admin'
    )
  );