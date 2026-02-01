/*
  # Workplace Collaboration and Storage

  1. New Tables
    - `workplace_teams` - Teams for collaboration
    - `workplace_channels` - Communication channels
    - `workplace_posts` - Social feed posts
    - `workplace_comments` - Comments on posts
    - `workplace_reactions` - Reactions to posts
    - `storage_usage` - Storage tracking
    
  2. Storage Buckets
    - `company-assets` - For company files
    
  3. Security
    - Enable RLS with company-based access
*/

-- Workplace Teams table
CREATE TABLE IF NOT EXISTS workplace_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  is_default boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, name)
);

ALTER TABLE workplace_teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage teams in their company"
  ON workplace_teams FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Workplace Channels table
CREATE TABLE IF NOT EXISTS workplace_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  team_id uuid REFERENCES workplace_teams(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  channel_type text DEFAULT 'public' CHECK (channel_type IN ('public', 'private', 'direct')),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage channels in their company"
  ON workplace_channels FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Workplace Posts table
CREATE TABLE IF NOT EXISTS workplace_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  channel_id uuid REFERENCES workplace_channels(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  attachments jsonb DEFAULT '[]',
  visibility text DEFAULT 'company' CHECK (visibility IN ('public', 'company', 'team', 'private')),
  is_pinned boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view posts in their company"
  ON workplace_posts FOR SELECT
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can create posts in their company"
  ON workplace_posts FOR INSERT
  TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()) AND author_id = auth.uid());

CREATE POLICY "Users can update their own posts"
  ON workplace_posts FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Users can delete their own posts"
  ON workplace_posts FOR DELETE
  TO authenticated
  USING (author_id = auth.uid());

-- Workplace Comments table
CREATE TABLE IF NOT EXISTS workplace_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES workplace_posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workplace_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view comments on posts in their company"
  ON workplace_comments FOR SELECT
  TO authenticated
  USING (
    post_id IN (
      SELECT id FROM workplace_posts WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Users can create comments"
  ON workplace_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid() AND
    post_id IN (
      SELECT id FROM workplace_posts WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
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

-- Workplace Reactions table
CREATE TABLE IF NOT EXISTS workplace_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES workplace_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction_type text NOT NULL CHECK (reaction_type IN ('like', 'love', 'celebrate', 'insightful')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, user_id, reaction_type)
);

ALTER TABLE workplace_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage reactions in their company"
  ON workplace_reactions FOR ALL
  TO authenticated
  USING (
    post_id IN (
      SELECT id FROM workplace_posts WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    user_id = auth.uid() AND
    post_id IN (
      SELECT id FROM workplace_posts WHERE company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- Storage Usage table
CREATE TABLE IF NOT EXISTS storage_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL UNIQUE REFERENCES companies(id) ON DELETE CASCADE,
  used_bytes bigint DEFAULT 0,
  max_bytes bigint,
  last_calculated timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE storage_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company storage usage"
  ON storage_usage FOR SELECT
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Create storage bucket for company assets
INSERT INTO storage.buckets (id, name, public)
VALUES ('company-assets', 'company-assets', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for company-assets bucket
CREATE POLICY "Users can view their company files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'company-assets' AND
    (storage.foldername(name))[1] = (SELECT company_id::text FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can upload files to their company folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'company-assets' AND
    (storage.foldername(name))[1] = (SELECT company_id::text FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can update their company files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'company-assets' AND
    (storage.foldername(name))[1] = (SELECT company_id::text FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can delete their company files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'company-assets' AND
    (storage.foldername(name))[1] = (SELECT company_id::text FROM profiles WHERE id = auth.uid())
  );

-- Add triggers
CREATE TRIGGER update_workplace_teams_updated_at BEFORE UPDATE ON workplace_teams FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_workplace_channels_updated_at BEFORE UPDATE ON workplace_channels FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_workplace_posts_updated_at BEFORE UPDATE ON workplace_posts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_workplace_comments_updated_at BEFORE UPDATE ON workplace_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();