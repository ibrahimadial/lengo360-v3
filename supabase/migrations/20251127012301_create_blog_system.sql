/*
  # Blog System for Platform

  1. New Tables
    - `blog_articles`
      - `id` (uuid, primary key)
      - `title` (text, article title)
      - `slug` (text, unique, URL-friendly identifier)
      - `excerpt` (text, short summary)
      - `content` (text, full article content in HTML)
      - `category` (text, article category)
      - `tags` (text[], array of tags)
      - `author_name` (text, author display name)
      - `featured_image` (text, URL to image)
      - `status` (text, draft/published/archived)
      - `published_at` (timestamptz, publication date)
      - `read_time` (text, estimated read time)
      - `views_count` (integer, number of views)
      - `created_by` (uuid, reference to platform_admins)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `blog_categories`
      - `id` (uuid, primary key)
      - `name` (text, unique)
      - `slug` (text, unique)
      - `description` (text)
      - `article_count` (integer)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Allow public read access to published articles
    - Restrict write access to platform admins only

  3. Indexes
    - Add index on slug for fast lookups
    - Add index on status for filtering
    - Add index on published_at for ordering
*/

-- Create blog_categories table
CREATE TABLE IF NOT EXISTS blog_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  article_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create blog_articles table
CREATE TABLE IF NOT EXISTS blog_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  excerpt text NOT NULL,
  content text NOT NULL,
  category text NOT NULL,
  tags text[] DEFAULT '{}',
  author_name text NOT NULL,
  featured_image text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at timestamptz,
  read_time text DEFAULT '5 min',
  views_count integer DEFAULT 0,
  created_by uuid REFERENCES platform_admins(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_blog_articles_slug ON blog_articles(slug);
CREATE INDEX IF NOT EXISTS idx_blog_articles_status ON blog_articles(status);
CREATE INDEX IF NOT EXISTS idx_blog_articles_published_at ON blog_articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_articles_category ON blog_articles(category);

-- Enable RLS
ALTER TABLE blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_articles ENABLE ROW LEVEL SECURITY;

-- Blog Categories Policies
CREATE POLICY "Anyone can view blog categories"
  ON blog_categories FOR SELECT
  USING (true);

CREATE POLICY "Platform admins can manage blog categories"
  ON blog_categories FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id::text = current_user
    )
  );

-- Blog Articles Policies
CREATE POLICY "Anyone can view published articles"
  ON blog_articles FOR SELECT
  USING (status = 'published' OR EXISTS (
    SELECT 1 FROM platform_admins
    WHERE platform_admins.id::text = current_user
  ));

CREATE POLICY "Platform admins can create articles"
  ON blog_articles FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id::text = current_user
    )
  );

CREATE POLICY "Platform admins can update articles"
  ON blog_articles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id::text = current_user
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id::text = current_user
    )
  );

CREATE POLICY "Platform admins can delete articles"
  ON blog_articles FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id::text = current_user
    )
  );

-- Insert default categories
INSERT INTO blog_categories (name, slug, description) VALUES
  ('Gestion', 'gestion', 'Conseils et stratégies pour optimiser la gestion d''entreprise'),
  ('Innovation', 'innovation', 'Tendances et innovations dans le monde des affaires'),
  ('Finance', 'finance', 'Gestion financière et comptabilité pour les entreprises'),
  ('RH', 'rh', 'Ressources humaines et management d''équipe'),
  ('Projet', 'projet', 'Gestion de projet et méthodologies'),
  ('Productivité', 'productivite', 'Outils et astuces pour gagner en productivité')
ON CONFLICT (slug) DO NOTHING;

-- Function to update article count in categories
CREATE OR REPLACE FUNCTION update_category_article_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'published' THEN
    UPDATE blog_categories 
    SET article_count = article_count + 1 
    WHERE slug = NEW.category;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != 'published' AND NEW.status = 'published' THEN
      UPDATE blog_categories 
      SET article_count = article_count + 1 
      WHERE slug = NEW.category;
    ELSIF OLD.status = 'published' AND NEW.status != 'published' THEN
      UPDATE blog_categories 
      SET article_count = article_count - 1 
      WHERE slug = NEW.category;
    END IF;
  ELSIF TG_OP = 'DELETE' AND OLD.status = 'published' THEN
    UPDATE blog_categories 
    SET article_count = article_count - 1 
    WHERE slug = OLD.category;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for article count
DROP TRIGGER IF EXISTS trigger_update_category_article_count ON blog_articles;
CREATE TRIGGER trigger_update_category_article_count
  AFTER INSERT OR UPDATE OR DELETE ON blog_articles
  FOR EACH ROW
  EXECUTE FUNCTION update_category_article_count();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_blog_article_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS trigger_update_blog_article_updated_at ON blog_articles;
CREATE TRIGGER trigger_update_blog_article_updated_at
  BEFORE UPDATE ON blog_articles
  FOR EACH ROW
  EXECUTE FUNCTION update_blog_article_updated_at();