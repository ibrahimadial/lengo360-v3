/*
  # Create Resources Module

  1. New Tables
    - `document_templates`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `category` (text) - type of document template
      - `title` (text) - template title
      - `description` (text) - template description
      - `content` (text) - template content/body
      - `file_url` (text) - optional file URL
      - `is_public` (boolean) - whether template is public for all companies
      - `created_by` (uuid, references auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `user_guides`
      - `id` (uuid, primary key)
      - `title` (text) - guide title
      - `category` (text) - guide category
      - `content` (text) - guide content
      - `video_url` (text) - optional video URL
      - `order_index` (integer) - display order
      - `is_published` (boolean)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `tips_advice`
      - `id` (uuid, primary key)
      - `title` (text) - tip title
      - `content` (text) - tip content
      - `category` (text) - tip category
      - `tags` (text[]) - searchable tags
      - `is_published` (boolean)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `partner_law_firms`
      - `id` (uuid, primary key)
      - `name` (text) - firm name
      - `specialties` (text[]) - areas of expertise
      - `address` (text)
      - `city` (text)
      - `country` (text)
      - `phone` (text)
      - `email` (text)
      - `website` (text)
      - `description` (text)
      - `logo_url` (text)
      - `is_verified` (boolean)
      - `rating` (decimal)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
*/

-- Document Templates Table
CREATE TABLE IF NOT EXISTS document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id),
  category text NOT NULL,
  title text NOT NULL,
  description text,
  content text NOT NULL,
  file_url text,
  is_public boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view public templates and their company templates"
  ON document_templates FOR SELECT
  TO authenticated
  USING (
    is_public = true OR
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert templates for their company"
  ON document_templates FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company templates"
  ON document_templates FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their company templates"
  ON document_templates FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- User Guides Table
CREATE TABLE IF NOT EXISTS user_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  content text NOT NULL,
  video_url text,
  order_index integer DEFAULT 0,
  is_published boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_guides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published guides"
  ON user_guides FOR SELECT
  TO authenticated
  USING (is_published = true);

-- Tips & Advice Table
CREATE TABLE IF NOT EXISTS tips_advice (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL,
  tags text[] DEFAULT '{}',
  is_published boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tips_advice ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published tips"
  ON tips_advice FOR SELECT
  TO authenticated
  USING (is_published = true);

-- Partner Law Firms Table
CREATE TABLE IF NOT EXISTS partner_law_firms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  specialties text[] DEFAULT '{}',
  address text,
  city text,
  country text DEFAULT 'Guinée',
  phone text,
  email text,
  website text,
  description text,
  logo_url text,
  is_verified boolean DEFAULT false,
  rating decimal(3,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE partner_law_firms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view verified law firms"
  ON partner_law_firms FOR SELECT
  TO authenticated
  USING (is_verified = true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_document_templates_company ON document_templates(company_id);
CREATE INDEX IF NOT EXISTS idx_document_templates_category ON document_templates(category);
CREATE INDEX IF NOT EXISTS idx_user_guides_category ON user_guides(category);
CREATE INDEX IF NOT EXISTS idx_tips_advice_category ON tips_advice(category);
CREATE INDEX IF NOT EXISTS idx_partner_law_firms_city ON partner_law_firms(city);