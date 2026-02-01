/*
  # Add RLS Policies for Workplace System

  ## Security Policies
  - Enable RLS on all workplace tables
  - Team-based access control
  - Member-only access to private content
*/

-- Enable RLS on all tables
ALTER TABLE workplace_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_event_attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE workplace_mentions ENABLE ROW LEVEL SECURITY;

-- Policies for workplace_teams
CREATE POLICY "Users can view teams in their company"
  ON workplace_teams FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create teams in their company"
  ON workplace_teams FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Team admins can update teams"
  ON workplace_teams FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Team admins can delete teams"
  ON workplace_teams FOR DELETE
  TO authenticated
  USING (
    id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Policies for workplace_team_members
CREATE POLICY "Users can view team members of their teams"
  ON workplace_team_members FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM workplace_team_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Team admins can add members"
  ON workplace_team_members FOR INSERT
  TO authenticated
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Team admins can update member roles"
  ON workplace_team_members FOR UPDATE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Users can leave teams"
  ON workplace_team_members FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() OR team_id IN (
    SELECT team_id FROM workplace_team_members
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- Policies for workplace_channels
CREATE POLICY "Team members can view channels"
  ON workplace_channels FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM workplace_team_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Team admins can create channels"
  ON workplace_channels FOR INSERT
  TO authenticated
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

CREATE POLICY "Team admins can update channels"
  ON workplace_channels FOR UPDATE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role IN ('admin', 'moderator')
    )
  )
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

CREATE POLICY "Team admins can delete channels"
  ON workplace_channels FOR DELETE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM workplace_team_members
      WHERE user_id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

-- Policies for workplace_posts
CREATE POLICY "Users can view posts in their channels"
  ON workplace_posts FOR SELECT
  TO authenticated
  USING (
    channel_id IN (
      SELECT c.id FROM workplace_channels c
      JOIN workplace_team_members tm ON c.team_id = tm.team_id
      WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can create posts"
  ON workplace_posts FOR INSERT
  TO authenticated
  WITH CHECK (
    channel_id IN (
      SELECT c.id FROM workplace_channels c
      JOIN workplace_team_members tm ON c.team_id = tm.team_id
      WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own posts"
  ON workplace_posts FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Users can delete their own posts"
  ON workplace_posts FOR DELETE
  TO authenticated
  USING (author_id = auth.uid());

-- Policies for workplace_comments
CREATE POLICY "Users can view comments on accessible posts"
  ON workplace_comments FOR SELECT
  TO authenticated
  USING (
    post_id IN (
      SELECT p.id FROM workplace_posts p
      JOIN workplace_channels c ON p.channel_id = c.id
      JOIN workplace_team_members tm ON c.team_id = tm.team_id
      WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create comments"
  ON workplace_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    post_id IN (
      SELECT p.id FROM workplace_posts p
      JOIN workplace_channels c ON p.channel_id = c.id
      JOIN workplace_team_members tm ON c.team_id = tm.team_id
      WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own comments"
  ON workplace_comments FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Users can delete their own comments"
  ON workplace_comments FOR DELETE
  TO authenticated
  USING (author_id = auth.uid());

-- Policies for workplace_reactions
CREATE POLICY "Users can view reactions"
  ON workplace_reactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can add reactions"
  ON workplace_reactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can remove their reactions"
  ON workplace_reactions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Policies for workplace_events
CREATE POLICY "Users can view events"
  ON workplace_events FOR SELECT
  TO authenticated
  USING (
    post_id IN (
      SELECT p.id FROM workplace_posts p
      JOIN workplace_channels c ON p.channel_id = c.id
      JOIN workplace_team_members tm ON c.team_id = tm.team_id
      WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create events"
  ON workplace_events FOR INSERT
  TO authenticated
  WITH CHECK (organizer_id = auth.uid());

CREATE POLICY "Organizers can update events"
  ON workplace_events FOR UPDATE
  TO authenticated
  USING (organizer_id = auth.uid())
  WITH CHECK (organizer_id = auth.uid());

CREATE POLICY "Organizers can delete events"
  ON workplace_events FOR DELETE
  TO authenticated
  USING (organizer_id = auth.uid());

-- Policies for workplace_event_attendees
CREATE POLICY "Users can view event attendees"
  ON workplace_event_attendees FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can RSVP to events"
  ON workplace_event_attendees FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their RSVP"
  ON workplace_event_attendees FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can remove their RSVP"
  ON workplace_event_attendees FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Policies for workplace_polls
CREATE POLICY "Users can view polls"
  ON workplace_polls FOR SELECT
  TO authenticated
  USING (
    post_id IN (
      SELECT p.id FROM workplace_posts p
      JOIN workplace_channels c ON p.channel_id = c.id
      JOIN workplace_team_members tm ON c.team_id = tm.team_id
      WHERE tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create polls"
  ON workplace_polls FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Policies for workplace_poll_votes
CREATE POLICY "Users can view poll votes"
  ON workplace_poll_votes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can vote on polls"
  ON workplace_poll_votes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can change their vote"
  ON workplace_poll_votes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Policies for workplace_mentions
CREATE POLICY "Users can view their mentions"
  ON workplace_mentions FOR SELECT
  TO authenticated
  USING (mentioned_user_id = auth.uid());

CREATE POLICY "Users can create mentions"
  ON workplace_mentions FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can mark mentions as read"
  ON workplace_mentions FOR UPDATE
  TO authenticated
  USING (mentioned_user_id = auth.uid())
  WITH CHECK (mentioned_user_id = auth.uid());
