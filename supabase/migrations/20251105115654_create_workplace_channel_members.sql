/*
  # Create Workplace Channel Members Table

  1. New Table
    - `workplace_channel_members`
      - `id` (uuid, primary key)
      - `channel_id` (uuid, foreign key to workplace_channels)
      - `user_id` (uuid, foreign key to auth.users)
      - `role` (text) - 'admin' or 'member'
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on the table
    - Add policies for channel members to view their memberships
    - Add policies for admins to manage memberships

  3. Notes
    - This table tracks which users have access to which channels
    - Used by HR when assigning channels to employees
*/

-- Create workplace_channel_members table
CREATE TABLE IF NOT EXISTS workplace_channel_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid REFERENCES workplace_channels(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(channel_id, user_id)
);

ALTER TABLE workplace_channel_members ENABLE ROW LEVEL SECURITY;

-- RLS Policies for workplace_channel_members

CREATE POLICY "Users can view their channel memberships"
  ON workplace_channel_members
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Channel admins can add members"
  ON workplace_channel_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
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

CREATE POLICY "Channel admins can remove members"
  ON workplace_channel_members
  FOR DELETE
  TO authenticated
  USING (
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

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_workplace_channel_members_channel ON workplace_channel_members(channel_id);
CREATE INDEX IF NOT EXISTS idx_workplace_channel_members_user ON workplace_channel_members(user_id);