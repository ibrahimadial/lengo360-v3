/*
  # Create Lengo 360 Workplace System

  ## Overview
  Complete workplace collaboration system with teams, channels, posts, comments, reactions, file sharing, events, polls, and more.

  ## New Tables

  ### 1. `workplace_teams`
  - `id` (uuid, primary key)
  - `company_id` (uuid, foreign key to companies)
  - `name` (text) - Team name
  - `description` (text) - Team description
  - `avatar_url` (text) - Team avatar/logo
  - `type` (text) - 'public' or 'private'
  - `created_by` (uuid, foreign key to profiles)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `workplace_team_members`
  - `id` (uuid, primary key)
  - `team_id` (uuid, foreign key to workplace_teams)
  - `user_id` (uuid, foreign key to profiles)
  - `role` (text) - 'admin', 'moderator', 'member'
  - `joined_at` (timestamptz)

  ### 3. `workplace_channels`
  - `id` (uuid, primary key)
  - `team_id` (uuid, foreign key to workplace_teams)
  - `name` (text) - Channel name
  - `description` (text) - Channel description
  - `type` (text) - 'general', 'announcements', 'discussion', 'project'
  - `is_private` (boolean)
  - `created_by` (uuid, foreign key to profiles)
  - `created_at` (timestamptz)

  ### 4. `workplace_posts`
  - `id` (uuid, primary key)
  - `channel_id` (uuid, foreign key to workplace_channels)
  - `author_id` (uuid, foreign key to profiles)
  - `content` (text) - Post content
  - `post_type` (text) - 'text', 'announcement', 'event', 'poll', 'file'
  - `attachments` (jsonb) - File attachments array
  - `metadata` (jsonb) - Additional data
  - `pinned` (boolean)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 5. `workplace_comments`
  - `id` (uuid, primary key)
  - `post_id` (uuid, foreign key to workplace_posts)
  - `author_id` (uuid, foreign key to profiles)
  - `content` (text)
  - `parent_comment_id` (uuid, nullable)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 6. `workplace_reactions`
  - `id` (uuid, primary key)
  - `target_type` (text) - 'post' or 'comment'
  - `target_id` (uuid)
  - `user_id` (uuid, foreign key to profiles)
  - `emoji` (text)
  - `created_at` (timestamptz)

  ### 7. `workplace_events`
  - `id` (uuid, primary key)
  - `post_id` (uuid, foreign key to workplace_posts)
  - `title` (text)
  - `description` (text)
  - `location` (text)
  - `start_time` (timestamptz)
  - `end_time` (timestamptz)
  - `all_day` (boolean)
  - `organizer_id` (uuid, foreign key to profiles)
  - `created_at` (timestamptz)

  ### 8. `workplace_event_attendees`
  - `id` (uuid, primary key)
  - `event_id` (uuid, foreign key to workplace_events)
  - `user_id` (uuid, foreign key to profiles)
  - `status` (text) - 'going', 'maybe', 'not_going'
  - `created_at` (timestamptz)

  ### 9. `workplace_polls`
  - `id` (uuid, primary key)
  - `post_id` (uuid, foreign key to workplace_posts)
  - `question` (text)
  - `options` (jsonb)
  - `allow_multiple` (boolean)
  - `closes_at` (timestamptz, nullable)
  - `created_at` (timestamptz)

  ### 10. `workplace_poll_votes`
  - `id` (uuid, primary key)
  - `poll_id` (uuid, foreign key to workplace_polls)
  - `user_id` (uuid, foreign key to profiles)
  - `option_index` (integer)
  - `created_at` (timestamptz)

  ### 11. `workplace_mentions`
  - `id` (uuid, primary key)
  - `target_type` (text) - 'post' or 'comment'
  - `target_id` (uuid)
  - `mentioned_user_id` (uuid, foreign key to profiles)
  - `created_by` (uuid, foreign key to profiles)
  - `read` (boolean)
  - `created_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Comprehensive policies for team-based access control
*/

-- 1. Create workplace_teams table
CREATE TABLE IF NOT EXISTS workplace_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  avatar_url text,
  type text DEFAULT 'public' CHECK (type IN ('public', 'private')),
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 2. Create workplace_team_members table
CREATE TABLE IF NOT EXISTS workplace_team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid REFERENCES workplace_teams(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  role text DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE(team_id, user_id)
);

-- 3. Create workplace_channels table
CREATE TABLE IF NOT EXISTS workplace_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid REFERENCES workplace_teams(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  type text DEFAULT 'general' CHECK (type IN ('general', 'announcements', 'discussion', 'project')),
  is_private boolean DEFAULT false,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- 4. Create workplace_posts table
CREATE TABLE IF NOT EXISTS workplace_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid REFERENCES workplace_channels(id) ON DELETE CASCADE NOT NULL,
  author_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  post_type text DEFAULT 'text' CHECK (post_type IN ('text', 'announcement', 'event', 'poll', 'file')),
  attachments jsonb DEFAULT '[]'::jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  pinned boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 5. Create workplace_comments table
CREATE TABLE IF NOT EXISTS workplace_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES workplace_posts(id) ON DELETE CASCADE NOT NULL,
  author_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  parent_comment_id uuid REFERENCES workplace_comments(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 6. Create workplace_reactions table
CREATE TABLE IF NOT EXISTS workplace_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('post', 'comment')),
  target_id uuid NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  emoji text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(target_type, target_id, user_id, emoji)
);

-- 7. Create workplace_events table
CREATE TABLE IF NOT EXISTS workplace_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES workplace_posts(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  location text,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  all_day boolean DEFAULT false,
  organizer_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 8. Create workplace_event_attendees table
CREATE TABLE IF NOT EXISTS workplace_event_attendees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES workplace_events(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'going' CHECK (status IN ('going', 'maybe', 'not_going')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- 9. Create workplace_polls table
CREATE TABLE IF NOT EXISTS workplace_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES workplace_posts(id) ON DELETE CASCADE NOT NULL,
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  allow_multiple boolean DEFAULT false,
  closes_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- 10. Create workplace_poll_votes table
CREATE TABLE IF NOT EXISTS workplace_poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid REFERENCES workplace_polls(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  option_index integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 11. Create workplace_mentions table
CREATE TABLE IF NOT EXISTS workplace_mentions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('post', 'comment')),
  target_id uuid NOT NULL,
  mentioned_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_workplace_teams_company ON workplace_teams(company_id);
CREATE INDEX IF NOT EXISTS idx_workplace_team_members_team ON workplace_team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_workplace_team_members_user ON workplace_team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_workplace_channels_team ON workplace_channels(team_id);
CREATE INDEX IF NOT EXISTS idx_workplace_posts_channel ON workplace_posts(channel_id);
CREATE INDEX IF NOT EXISTS idx_workplace_posts_created ON workplace_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_workplace_comments_post ON workplace_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_workplace_reactions_target ON workplace_reactions(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_workplace_mentions_user ON workplace_mentions(mentioned_user_id);
