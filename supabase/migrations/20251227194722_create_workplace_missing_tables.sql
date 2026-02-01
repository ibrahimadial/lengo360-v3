/*
  # Create Workplace Missing Tables

  1. New Tables
    - `workplace_channel_members`
      - Members of workplace channels
      - `id` (uuid, primary key)
      - `channel_id` (uuid, references workplace_channels)
      - `user_id` (uuid, references auth.users)
      
    - `workplace_team_members`
      - Members of workplace teams
      - `id` (uuid, primary key)
      - `team_id` (uuid, references workplace_teams)
      - `user_id` (uuid, references auth.users)
      
    - `workplace_departments`
      - Workplace departments
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text)
      
    - `workplace_department_members`
      - Members of workplace departments
      - `id` (uuid, primary key)
      - `department_id` (uuid, references workplace_departments)
      - `user_id` (uuid, references auth.users)
      
    - `workplace_documents`
      - Shared documents in workplace
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `file_url` (text)
      
    - `workplace_document_members`
      - Access control for workplace documents
      - `id` (uuid, primary key)
      - `document_id` (uuid, references workplace_documents)
      - `user_id` (uuid, references auth.users)
      
    - `workplace_events`
      - Workplace events/meetings
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `event_date` (timestamptz)
      
    - `workplace_event_attendees`
      - Attendees of workplace events
      - `id` (uuid, primary key)
      - `event_id` (uuid, references workplace_events)
      - `user_id` (uuid, references auth.users)
      
    - `workplace_polls`
      - Workplace polls
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `question` (text)
      
    - `workplace_poll_votes`
      - Votes for workplace polls
      - `id` (uuid, primary key)
      - `poll_id` (uuid, references workplace_polls)
      - `user_id` (uuid, references auth.users)
      - `option` (text)
      
    - `workplace_mentions`
      - User mentions in workplace
      - `id` (uuid, primary key)
      - `post_id` (uuid, references workplace_posts)
      - `mentioned_user_id` (uuid, references auth.users)
      
    - `work_health`
      - Employee wellbeing check-ins
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `user_id` (uuid, references auth.users)
      - `mood_level` (integer)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for company access
*/

-- Workplace Channel Members
CREATE TABLE IF NOT EXISTS workplace_channel_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid REFERENCES workplace_channels(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  role text DEFAULT 'member',
  joined_at timestamptz DEFAULT now(),
  UNIQUE(channel_id, user_id)
);

ALTER TABLE workplace_channel_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Channel members can view membership"
  ON workplace_channel_members FOR SELECT
  TO authenticated
  USING (
    channel_id IN (
      SELECT id FROM workplace_channels WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Workplace Team Members
CREATE TABLE IF NOT EXISTS workplace_team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid REFERENCES workplace_teams(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  role text DEFAULT 'member',
  joined_at timestamptz DEFAULT now(),
  UNIQUE(team_id, user_id)
);

ALTER TABLE workplace_team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Team members can view membership"
  ON workplace_team_members FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT id FROM workplace_teams WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Workplace Departments
CREATE TABLE IF NOT EXISTS workplace_departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view workplace departments"
  ON workplace_departments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Workplace Department Members
CREATE TABLE IF NOT EXISTS workplace_department_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid REFERENCES workplace_departments(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(department_id, user_id)
);

ALTER TABLE workplace_department_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Department members can view membership"
  ON workplace_department_members FOR SELECT
  TO authenticated
  USING (
    department_id IN (
      SELECT id FROM workplace_departments WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Workplace Documents
CREATE TABLE IF NOT EXISTS workplace_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  file_size integer,
  description text,
  visibility text DEFAULT 'company',
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view workplace documents"
  ON workplace_documents FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Workplace Document Members
CREATE TABLE IF NOT EXISTS workplace_document_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES workplace_documents(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  can_edit boolean DEFAULT false,
  added_at timestamptz DEFAULT now(),
  UNIQUE(document_id, user_id)
);

ALTER TABLE workplace_document_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Document members can view access"
  ON workplace_document_members FOR SELECT
  TO authenticated
  USING (
    document_id IN (
      SELECT id FROM workplace_documents WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Workplace Events
CREATE TABLE IF NOT EXISTS workplace_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  event_date timestamptz NOT NULL,
  end_date timestamptz,
  location text,
  event_type text DEFAULT 'meeting',
  is_all_day boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view workplace events"
  ON workplace_events FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Workplace Event Attendees
CREATE TABLE IF NOT EXISTS workplace_event_attendees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES workplace_events(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  status text DEFAULT 'pending',
  response_at timestamptz,
  UNIQUE(event_id, user_id)
);

ALTER TABLE workplace_event_attendees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Event attendees can view attendance"
  ON workplace_event_attendees FOR SELECT
  TO authenticated
  USING (
    event_id IN (
      SELECT id FROM workplace_events WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Workplace Polls
CREATE TABLE IF NOT EXISTS workplace_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL,
  expires_at timestamptz,
  is_anonymous boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_polls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view workplace polls"
  ON workplace_polls FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Workplace Poll Votes
CREATE TABLE IF NOT EXISTS workplace_poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid REFERENCES workplace_polls(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  option_index integer NOT NULL,
  voted_at timestamptz DEFAULT now(),
  UNIQUE(poll_id, user_id)
);

ALTER TABLE workplace_poll_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view poll votes"
  ON workplace_poll_votes FOR SELECT
  TO authenticated
  USING (
    poll_id IN (
      SELECT id FROM workplace_polls WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Workplace Mentions
CREATE TABLE IF NOT EXISTS workplace_mentions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES workplace_posts(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES workplace_comments(id) ON DELETE CASCADE,
  mentioned_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_mentions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Mentioned users can view mentions"
  ON workplace_mentions FOR SELECT
  TO authenticated
  USING (mentioned_user_id = auth.uid());

-- Work Health
CREATE TABLE IF NOT EXISTS work_health (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  check_in_date date NOT NULL,
  mood_level integer NOT NULL,
  stress_level integer,
  energy_level integer,
  notes text,
  is_anonymous boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE work_health ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own health check-ins"
  ON work_health FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create own health check-ins"
  ON work_health FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_workplace_channel_members_channel ON workplace_channel_members(channel_id);
CREATE INDEX IF NOT EXISTS idx_workplace_team_members_team ON workplace_team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_workplace_departments_company ON workplace_departments(company_id);
CREATE INDEX IF NOT EXISTS idx_workplace_department_members_dept ON workplace_department_members(department_id);
CREATE INDEX IF NOT EXISTS idx_workplace_documents_company ON workplace_documents(company_id);
CREATE INDEX IF NOT EXISTS idx_workplace_document_members_doc ON workplace_document_members(document_id);
CREATE INDEX IF NOT EXISTS idx_workplace_events_company ON workplace_events(company_id);
CREATE INDEX IF NOT EXISTS idx_workplace_event_attendees_event ON workplace_event_attendees(event_id);
CREATE INDEX IF NOT EXISTS idx_workplace_polls_company ON workplace_polls(company_id);
CREATE INDEX IF NOT EXISTS idx_workplace_poll_votes_poll ON workplace_poll_votes(poll_id);
CREATE INDEX IF NOT EXISTS idx_workplace_mentions_user ON workplace_mentions(mentioned_user_id);
CREATE INDEX IF NOT EXISTS idx_work_health_user ON work_health(user_id);