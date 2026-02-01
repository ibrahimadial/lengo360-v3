/*
  # Create Marketing and Promotion Tables

  1. New Tables
    - `promotion_campaigns`
      - Marketing campaigns
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text)
      - `campaign_type` (text)
      
    - `campaign_analytics`
      - Analytics for campaigns
      - `id` (uuid, primary key)
      - `campaign_id` (uuid, references promotion_campaigns)
      - `metric_name` (text)
      - `metric_value` (numeric)
      
    - `campaign_recipients`
      - Recipients of campaigns
      - `id` (uuid, primary key)
      - `campaign_id` (uuid, references promotion_campaigns)
      - `recipient_email` (text)
      
    - `sms_templates`
      - SMS message templates
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text)
      - `template` (text)
      
    - `professional_notes`
      - Professional notes/memos
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `title` (text)
      - `content` (text)
      
    - `platform_communication_campaigns`
      - Platform-wide campaigns
      - `id` (uuid, primary key)
      - `title` (text)
      - `message` (text)
      
    - `platform_campaign_recipients`
      - Recipients of platform campaigns
      - `id` (uuid, primary key)
      - `campaign_id` (uuid, references platform_communication_campaigns)
      - `company_id` (uuid, references companies)
      
    - `company_segmentation_data`
      - Data for company segmentation
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `segment_type` (text)
      - `data` (jsonb)
      
  2. Security
    - Enable RLS on all tables
    - Add policies for company access
*/

-- Promotion Campaigns
CREATE TABLE IF NOT EXISTS promotion_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  campaign_type text NOT NULL,
  description text,
  status text DEFAULT 'draft',
  start_date timestamptz,
  end_date timestamptz,
  budget numeric(15,2),
  currency text DEFAULT 'XOF',
  target_audience text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE promotion_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view promotion campaigns"
  ON promotion_campaigns FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage promotion campaigns"
  ON promotion_campaigns FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Campaign Analytics
CREATE TABLE IF NOT EXISTS campaign_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES promotion_campaigns(id) ON DELETE CASCADE,
  metric_name text NOT NULL,
  metric_value numeric(15,2) NOT NULL,
  metric_type text DEFAULT 'count',
  recorded_at timestamptz DEFAULT now(),
  metadata jsonb
);

ALTER TABLE campaign_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Campaign analytics inherit campaign access"
  ON campaign_analytics FOR SELECT
  TO authenticated
  USING (
    campaign_id IN (
      SELECT id FROM promotion_campaigns WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Campaign Recipients
CREATE TABLE IF NOT EXISTS campaign_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES promotion_campaigns(id) ON DELETE CASCADE,
  recipient_type text NOT NULL,
  recipient_email text,
  recipient_phone text,
  status text DEFAULT 'pending',
  sent_at timestamptz,
  opened_at timestamptz,
  clicked_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE campaign_recipients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Campaign recipients inherit campaign access"
  ON campaign_recipients FOR SELECT
  TO authenticated
  USING (
    campaign_id IN (
      SELECT id FROM promotion_campaigns WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- SMS Templates
CREATE TABLE IF NOT EXISTS sms_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  template text NOT NULL,
  variables jsonb DEFAULT '[]'::jsonb,
  category text,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sms_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view SMS templates"
  ON sms_templates FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage SMS templates"
  ON sms_templates FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Professional Notes
CREATE TABLE IF NOT EXISTS professional_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  category text,
  tags text[],
  is_pinned boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE professional_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view professional notes"
  ON professional_notes FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can manage professional notes"
  ON professional_notes FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Platform Communication Campaigns
CREATE TABLE IF NOT EXISTS platform_communication_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  campaign_type text NOT NULL,
  status text DEFAULT 'draft',
  scheduled_at timestamptz,
  sent_at timestamptz,
  target_segments jsonb,
  created_by uuid REFERENCES platform_admins(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE platform_communication_campaigns ENABLE ROW LEVEL SECURITY;

-- Platform Campaign Recipients
CREATE TABLE IF NOT EXISTS platform_campaign_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES platform_communication_campaigns(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  status text DEFAULT 'pending',
  sent_at timestamptz,
  opened_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE platform_campaign_recipients ENABLE ROW LEVEL SECURITY;

-- Company Segmentation Data
CREATE TABLE IF NOT EXISTS company_segmentation_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  segment_type text NOT NULL,
  segment_value text,
  data jsonb DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, segment_type)
);

ALTER TABLE company_segmentation_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view segmentation data"
  ON company_segmentation_data FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_promotion_campaigns_company ON promotion_campaigns(company_id);
CREATE INDEX IF NOT EXISTS idx_campaign_analytics_campaign ON campaign_analytics(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_campaign ON campaign_recipients(campaign_id);
CREATE INDEX IF NOT EXISTS idx_sms_templates_company ON sms_templates(company_id);
CREATE INDEX IF NOT EXISTS idx_professional_notes_company ON professional_notes(company_id);
CREATE INDEX IF NOT EXISTS idx_platform_campaign_recipients_campaign ON platform_campaign_recipients(campaign_id);
CREATE INDEX IF NOT EXISTS idx_company_segmentation_company ON company_segmentation_data(company_id);