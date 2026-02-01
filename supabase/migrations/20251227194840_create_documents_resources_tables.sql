/*
  # Create Documents and Resources Tables

  1. New Tables
    - `document_templates`
      - Document templates library
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `template_type` (text)
      - `content` (text)
      
    - `tips_advice`
      - Tips and advice for users
      - `id` (uuid, primary key)
      - `title` (text)
      - `content` (text)
      - `category` (text)
      
    - `user_guides`
      - User guides and documentation
      - `id` (uuid, primary key)
      - `title` (text)
      - `content` (text)
      - `category` (text)
      
    - `partner_law_firms`
      - Platform partner law firms
      - `id` (uuid, primary key)
      - `name` (text)
      - `contact_info` (text)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for appropriate access
*/

-- Document Templates
CREATE TABLE IF NOT EXISTS document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  template_type text NOT NULL,
  content text NOT NULL,
  description text,
  category text,
  variables jsonb DEFAULT '[]'::jsonb,
  is_public boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view own document templates"
  ON document_templates FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    ) OR is_public = true
  );

CREATE POLICY "Company members can manage own document templates"
  ON document_templates FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Tips Advice
CREATE TABLE IF NOT EXISTS tips_advice (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL,
  tags text[],
  difficulty_level text DEFAULT 'beginner',
  is_published boolean DEFAULT true,
  views_count integer DEFAULT 0,
  helpful_count integer DEFAULT 0,
  created_by uuid REFERENCES platform_admins(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tips_advice ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published tips"
  ON tips_advice FOR SELECT
  USING (is_published = true);

-- User Guides
CREATE TABLE IF NOT EXISTS user_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL,
  module text,
  order_index integer DEFAULT 0,
  difficulty_level text DEFAULT 'beginner',
  estimated_time integer,
  is_published boolean DEFAULT true,
  views_count integer DEFAULT 0,
  helpful_count integer DEFAULT 0,
  created_by uuid REFERENCES platform_admins(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_guides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published user guides"
  ON user_guides FOR SELECT
  USING (is_published = true);

-- Partner Law Firms
CREATE TABLE IF NOT EXISTS partner_law_firms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_name text,
  email text,
  phone text,
  address text,
  city text,
  country text,
  specializations text[],
  description text,
  website text,
  is_active boolean DEFAULT true,
  verified boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE partner_law_firms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active partner law firms"
  ON partner_law_firms FOR SELECT
  USING (is_active = true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_document_templates_company ON document_templates(company_id);
CREATE INDEX IF NOT EXISTS idx_document_templates_type ON document_templates(template_type);
CREATE INDEX IF NOT EXISTS idx_tips_advice_category ON tips_advice(category);
CREATE INDEX IF NOT EXISTS idx_user_guides_category ON user_guides(category);
CREATE INDEX IF NOT EXISTS idx_user_guides_module ON user_guides(module);
CREATE INDEX IF NOT EXISTS idx_partner_law_firms_country ON partner_law_firms(country);