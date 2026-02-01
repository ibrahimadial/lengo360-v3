/*
  # Create CRM Advanced Tables

  1. New Tables
    - `crm_tags`
      - Tags for organizing CRM contacts
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text)
      - `color` (text)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for company access
*/

-- CRM Tags
CREATE TABLE IF NOT EXISTS crm_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text DEFAULT '#3B82F6',
  description text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, name)
);

ALTER TABLE crm_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view CRM tags"
  ON crm_tags FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage CRM tags"
  ON crm_tags FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_crm_tags_company ON crm_tags(company_id);