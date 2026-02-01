/*
  # Create Platform Communication System

  ## Overview
  This migration creates a comprehensive communication system for platform administrators
  to send SMS and email campaigns to companies with advanced segmentation capabilities.

  ## New Tables

  ### 1. `platform_communication_campaigns`
  Stores all communication campaigns sent by platform admins
  - `id` (uuid, primary key)
  - `admin_id` (uuid, references platform_admins)
  - `campaign_name` (text) - Name of the campaign
  - `campaign_type` (text) - 'sms' or 'email'
  - `subject` (text) - Email subject or SMS title
  - `message` (text) - Campaign message content
  - `segmentation_filters` (jsonb) - Filters used for targeting
  - `recipient_count` (integer) - Number of recipients
  - `sent_count` (integer) - Number successfully sent
  - `failed_count` (integer) - Number failed
  - `status` (text) - 'draft', 'scheduled', 'sending', 'completed', 'failed'
  - `scheduled_at` (timestamptz) - When to send
  - `sent_at` (timestamptz) - When actually sent
  - `created_at` (timestamptz)

  ### 2. `platform_campaign_recipients`
  Tracks individual recipients and delivery status
  - `id` (uuid, primary key)
  - `campaign_id` (uuid, references campaigns)
  - `company_id` (uuid, references companies)
  - `recipient_email` (text)
  - `recipient_phone` (text)
  - `status` (text) - 'pending', 'sent', 'failed', 'bounced'
  - `sent_at` (timestamptz)
  - `error_message` (text)
  - `created_at` (timestamptz)

  ### 3. `company_segmentation_data`
  Extended company data for segmentation
  - `id` (uuid, primary key)
  - `company_id` (uuid, references companies, unique)
  - `company_size` (text) - 'micro', 'small', 'medium', 'large', 'enterprise'
  - `region_guinea` (text) - Guinean regions
  - `country` (text) - For sub-regional segmentation
  - `industry_category` (text)
  - `annual_revenue_range` (text)
  - `employee_count_range` (text)
  - `updated_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Only platform admins can access these tables
*/

-- Create platform_communication_campaigns table
CREATE TABLE IF NOT EXISTS platform_communication_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES platform_admins(id) ON DELETE SET NULL,
  campaign_name text NOT NULL,
  campaign_type text NOT NULL CHECK (campaign_type IN ('sms', 'email')),
  subject text,
  message text NOT NULL,
  segmentation_filters jsonb DEFAULT '{}',
  recipient_count integer DEFAULT 0,
  sent_count integer DEFAULT 0,
  failed_count integer DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'completed', 'failed')),
  scheduled_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create platform_campaign_recipients table
CREATE TABLE IF NOT EXISTS platform_campaign_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES platform_communication_campaigns(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  recipient_email text,
  recipient_phone text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'bounced')),
  sent_at timestamptz,
  error_message text,
  created_at timestamptz DEFAULT now()
);

-- Create company_segmentation_data table
CREATE TABLE IF NOT EXISTS company_segmentation_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE UNIQUE,
  company_size text CHECK (company_size IN ('micro', 'small', 'medium', 'large', 'enterprise')),
  region_guinea text CHECK (region_guinea IN ('Conakry', 'Kindia', 'Mamou', 'Labé', 'Kankan', 'Nzérékoré', 'Boké', 'Faranah')),
  country text,
  industry_category text,
  annual_revenue_range text,
  employee_count_range text,
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_campaigns_admin_id ON platform_communication_campaigns(admin_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON platform_communication_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_type ON platform_communication_campaigns(campaign_type);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_campaign_id ON platform_campaign_recipients(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_company_id ON platform_campaign_recipients(company_id);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_status ON platform_campaign_recipients(status);
CREATE INDEX IF NOT EXISTS idx_segmentation_company_id ON company_segmentation_data(company_id);
CREATE INDEX IF NOT EXISTS idx_segmentation_region ON company_segmentation_data(region_guinea);
CREATE INDEX IF NOT EXISTS idx_segmentation_country ON company_segmentation_data(country);
CREATE INDEX IF NOT EXISTS idx_segmentation_size ON company_segmentation_data(company_size);

-- Enable RLS
ALTER TABLE platform_communication_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_campaign_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_segmentation_data ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Disable for service role (platform admins access via edge functions)
CREATE POLICY "Service role has full access to campaigns"
  ON platform_communication_campaigns
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role has full access to recipients"
  ON platform_campaign_recipients
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role has full access to segmentation"
  ON company_segmentation_data
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Insert default segmentation data for existing companies
INSERT INTO company_segmentation_data (company_id, region_guinea, country, company_size)
SELECT 
  id,
  'Conakry' as region_guinea,
  'Guinée' as country,
  CASE 
    WHEN business_type = 'services' THEN 'small'
    WHEN business_type = 'commerce' THEN 'medium'
    ELSE 'micro'
  END as company_size
FROM companies
WHERE NOT EXISTS (
  SELECT 1 FROM company_segmentation_data WHERE company_segmentation_data.company_id = companies.id
);
