/*
  # Create Business Opportunities Table

  1. New Tables
    - `business_opportunities`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies) - Company posting opportunity
      - `title` (text) - Opportunity title
      - `description` (text) - Detailed description
      - `category` (text) - partnership/investment/service/product/collaboration
      - `budget_range` (text) - Budget range if applicable
      - `deadline` (date) - Application deadline
      - `requirements` (text) - Requirements or qualifications
      - `status` (text) - open/closed/filled
      - `visibility` (text) - public/network/private
      - `tags` (text[]) - Opportunity tags
      - `contact_info` (jsonb) - Contact information
      - `created_by` (uuid, foreign key to auth.users)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `opportunity_applications`
      - `id` (uuid, primary key)
      - `opportunity_id` (uuid, foreign key to business_opportunities)
      - `company_id` (uuid, foreign key to companies) - Applying company
      - `user_id` (uuid, foreign key to auth.users) - Applying user
      - `message` (text) - Application message
      - `status` (text) - pending/accepted/rejected
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Add policies for companies to manage opportunities
*/

CREATE TABLE IF NOT EXISTS business_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  category text DEFAULT 'partnership' CHECK (category IN ('partnership', 'investment', 'service', 'product', 'collaboration')),
  budget_range text,
  deadline date,
  requirements text,
  status text DEFAULT 'open' CHECK (status IN ('open', 'closed', 'filled')),
  visibility text DEFAULT 'network' CHECK (visibility IN ('public', 'network', 'private')),
  tags text[],
  contact_info jsonb DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS opportunity_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid REFERENCES business_opportunities(id) ON DELETE CASCADE NOT NULL,
  company_id uuid REFERENCES companies(id) NOT NULL,
  user_id uuid REFERENCES auth.users(id) NOT NULL,
  message text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(opportunity_id, company_id)
);

ALTER TABLE business_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunity_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public opportunities are visible to all authenticated users"
  ON business_opportunities FOR SELECT
  TO authenticated
  USING (
    visibility = 'public'
    OR company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    OR (
      visibility = 'network' 
      AND company_id IN (
        SELECT requester_company_id FROM network_connections 
        WHERE receiver_company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
          AND status = 'accepted'
        UNION
        SELECT receiver_company_id FROM network_connections 
        WHERE requester_company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
          AND status = 'accepted'
      )
    )
  );

CREATE POLICY "Users can create opportunities for their company"
  ON business_opportunities FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company's opportunities"
  ON business_opportunities FOR UPDATE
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

CREATE POLICY "Users can delete their company's opportunities"
  ON business_opportunities FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view applications to their opportunities"
  ON opportunity_applications FOR SELECT
  TO authenticated
  USING (
    opportunity_id IN (
      SELECT id FROM business_opportunities 
      WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
    OR company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can apply to opportunities for their company"
  ON opportunity_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND user_id = auth.uid()
  );

CREATE POLICY "Opportunity owners can update applications"
  ON opportunity_applications FOR UPDATE
  TO authenticated
  USING (
    opportunity_id IN (
      SELECT id FROM business_opportunities 
      WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    opportunity_id IN (
      SELECT id FROM business_opportunities 
      WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );
