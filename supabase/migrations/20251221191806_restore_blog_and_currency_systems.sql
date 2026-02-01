/*
  # Restore Blog and Currency Exchange Systems

  1. New Tables
    - `blog_categories` - Blog article categories
    - `blog_articles` - Blog articles
    - `currency_exchange_rates` - Currency exchange rates for conversions

  2. Changes
    - Add `turnstile_enabled` column to `platform_settings`

  3. Security
    - Disable RLS for portal admin access
    - Public can view published blog articles
*/

-- 1. Create blog_categories table
CREATE TABLE IF NOT EXISTS blog_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  article_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- 2. Create blog_articles table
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

-- 3. Create currency_exchange_rates table
CREATE TABLE IF NOT EXISTS currency_exchange_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_currency text NOT NULL,
  to_currency text NOT NULL,
  rate numeric(20,10) NOT NULL,
  buy_rate numeric(20,10),
  sell_rate numeric(20,10),
  last_updated timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(from_currency, to_currency)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_blog_articles_slug ON blog_articles(slug);
CREATE INDEX IF NOT EXISTS idx_blog_articles_status ON blog_articles(status);
CREATE INDEX IF NOT EXISTS idx_blog_articles_published_at ON blog_articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_articles_category ON blog_articles(category);
CREATE INDEX IF NOT EXISTS idx_currency_rates_pair ON currency_exchange_rates(from_currency, to_currency);

-- Disable RLS
ALTER TABLE blog_categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE blog_articles DISABLE ROW LEVEL SECURITY;
ALTER TABLE currency_exchange_rates DISABLE ROW LEVEL SECURITY;

-- Add turnstile_enabled column to platform_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'turnstile_enabled'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN turnstile_enabled boolean DEFAULT false;
  END IF;
END $$;

-- Insert default blog categories
INSERT INTO blog_categories (name, slug, description) VALUES
  ('Gestion', 'gestion', 'Conseils et stratégies pour optimiser la gestion d''entreprise'),
  ('Innovation', 'innovation', 'Tendances et innovations dans le monde des affaires'),
  ('Finance', 'finance', 'Gestion financière et comptabilité pour les entreprises'),
  ('RH', 'rh', 'Ressources humaines et management d''équipe'),
  ('Projet', 'projet', 'Gestion de projet et méthodologies'),
  ('Productivité', 'productivite', 'Outils et astuces pour gagner en productivité')
ON CONFLICT (slug) DO NOTHING;

-- Insert default currency rates (base rates - should be updated via API)
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate, buy_rate, sell_rate) VALUES
  ('GNF', 'XOF', 0.0508, 0.0500, 0.0516),
  ('XOF', 'GNF', 19.685, 19.380, 20.000),
  ('MAD', 'GNF', 860.00, 850.00, 870.00),
  ('GNF', 'MAD', 0.001163, 0.001149, 0.001176),
  ('MAD', 'XOF', 43.70, 43.18, 44.23),
  ('XOF', 'MAD', 0.02289, 0.02261, 0.02316),
  ('USD', 'GNF', 8600.00, 8500.00, 8700.00),
  ('GNF', 'USD', 0.000116, 0.000115, 0.000118),
  ('USD', 'XOF', 656.00, 648.00, 664.00),
  ('XOF', 'USD', 0.001524, 0.001506, 0.001543),
  ('USD', 'MAD', 10.00, 9.90, 10.10),
  ('MAD', 'USD', 0.100, 0.099, 0.101)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- Function to update article count in categories
CREATE OR REPLACE FUNCTION update_category_article_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'published' THEN
    UPDATE blog_categories SET article_count = article_count + 1 WHERE slug = NEW.category;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != 'published' AND NEW.status = 'published' THEN
      UPDATE blog_categories SET article_count = article_count + 1 WHERE slug = NEW.category;
    ELSIF OLD.status = 'published' AND NEW.status != 'published' THEN
      UPDATE blog_categories SET article_count = article_count - 1 WHERE slug = NEW.category;
    END IF;
  ELSIF TG_OP = 'DELETE' AND OLD.status = 'published' THEN
    UPDATE blog_categories SET article_count = article_count - 1 WHERE slug = OLD.category;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
DROP TRIGGER IF EXISTS trigger_update_category_article_count ON blog_articles;
CREATE TRIGGER trigger_update_category_article_count
  AFTER INSERT OR UPDATE OR DELETE ON blog_articles
  FOR EACH ROW
  EXECUTE FUNCTION update_category_article_count();

CREATE OR REPLACE FUNCTION update_blog_article_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_blog_article_updated_at ON blog_articles;
CREATE TRIGGER trigger_update_blog_article_updated_at
  BEFORE UPDATE ON blog_articles
  FOR EACH ROW
  EXECUTE FUNCTION update_blog_article_updated_at();
