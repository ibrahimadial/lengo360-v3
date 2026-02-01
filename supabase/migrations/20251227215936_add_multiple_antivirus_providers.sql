/*
  # Add Multiple Antivirus Providers

  1. Changes
    - Extend provider enum to support multiple antivirus services
    - Add provider-specific configuration fields
    - Add provider status and health check
    - Add usage statistics per provider

  2. Supported Providers
    - ClamAV REST API (local/docker)
    - ClamAV Cloud
    - Cloudmersive
    - VirusTotal
    - MetaDefender
    - Custom endpoint

  3. New Fields
    - provider_name: Display name
    - provider_features: JSON with provider capabilities
    - health_check_url: URL to check provider status
    - last_health_check: Last health check timestamp
    - health_status: Provider health status
    - monthly_quota: Monthly scan quota
    - monthly_usage: Current month usage
    - cost_per_scan: Cost per scan (for budgeting)
*/

-- Drop existing constraint
ALTER TABLE antivirus_settings
DROP CONSTRAINT IF EXISTS antivirus_settings_provider_check;

-- Update provider to support more options
ALTER TABLE antivirus_settings
ADD COLUMN IF NOT EXISTS provider_name text,
ADD COLUMN IF NOT EXISTS provider_features jsonb DEFAULT '{}',
ADD COLUMN IF NOT EXISTS health_check_url text,
ADD COLUMN IF NOT EXISTS last_health_check timestamptz,
ADD COLUMN IF NOT EXISTS health_status text DEFAULT 'unknown' CHECK (health_status IN ('healthy', 'degraded', 'down', 'unknown')),
ADD COLUMN IF NOT EXISTS monthly_quota integer,
ADD COLUMN IF NOT EXISTS monthly_usage integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS usage_reset_at timestamptz DEFAULT date_trunc('month', now() + interval '1 month'),
ADD COLUMN IF NOT EXISTS cost_per_scan numeric(10,6) DEFAULT 0,
ADD COLUMN IF NOT EXISTS requires_api_key boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS api_key_label text,
ADD COLUMN IF NOT EXISTS provider_docs_url text;

-- Add new provider constraint
ALTER TABLE antivirus_settings
ADD CONSTRAINT antivirus_settings_provider_check
CHECK (provider IN (
  'clamav_rest',
  'clamav_cloud',
  'cloudmersive',
  'virustotal',
  'metadefender',
  'custom'
));

-- Update existing record to have more details
UPDATE antivirus_settings
SET
  provider = 'clamav_rest',
  provider_name = 'ClamAV REST API',
  requires_api_key = false,
  provider_features = jsonb_build_object(
    'real_time_scanning', true,
    'archive_scanning', true,
    'max_file_size_mb', 100,
    'supported_formats', ARRAY['all']
  ),
  provider_docs_url = 'https://github.com/mkodockx/docker-clamav-rest-api'
WHERE provider = 'clamav_rest' OR provider = 'clamav';

-- Create function to reset monthly usage
CREATE OR REPLACE FUNCTION reset_monthly_antivirus_usage()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE antivirus_settings
  SET
    monthly_usage = 0,
    usage_reset_at = date_trunc('month', now() + interval '1 month')
  WHERE usage_reset_at <= now();
END;
$$;

-- Create function to check if scan quota is available
CREATE OR REPLACE FUNCTION has_antivirus_quota()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  settings_record RECORD;
BEGIN
  -- Reset monthly usage if needed
  PERFORM reset_monthly_antivirus_usage();

  SELECT enabled, monthly_usage, monthly_quota
  INTO settings_record
  FROM antivirus_settings
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- If no quota set, allow unlimited
  IF settings_record.monthly_quota IS NULL THEN
    RETURN settings_record.enabled;
  END IF;

  RETURN settings_record.enabled
    AND settings_record.monthly_usage < settings_record.monthly_quota;
END;
$$;

-- Create function to increment monthly usage
CREATE OR REPLACE FUNCTION increment_monthly_antivirus_usage()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Reset if needed
  PERFORM reset_monthly_antivirus_usage();

  -- Increment usage
  UPDATE antivirus_settings
  SET monthly_usage = monthly_usage + 1
  WHERE id = (SELECT id FROM antivirus_settings LIMIT 1);
END;
$$;

-- Insert default provider configurations (inactive)
INSERT INTO antivirus_settings (
  provider,
  provider_name,
  api_endpoint,
  enabled,
  requires_api_key,
  api_key_label,
  provider_features,
  provider_docs_url,
  scan_on_upload,
  auto_quarantine,
  max_file_size_mb,
  scan_timeout_seconds,
  monthly_quota
) VALUES
(
  'clamav_cloud',
  'ClamAV Cloud',
  'https://api.clamav.cloud/v1/scan',
  false,
  true,
  'ClamAV Cloud API Key',
  jsonb_build_object(
    'real_time_scanning', true,
    'archive_scanning', true,
    'max_file_size_mb', 50,
    'supported_formats', ARRAY['all']
  ),
  'https://clamav.cloud/docs',
  true,
  true,
  50,
  30,
  1000
),
(
  'cloudmersive',
  'Cloudmersive Virus Scan',
  'https://api.cloudmersive.com/virus/scan/file',
  false,
  true,
  'Cloudmersive API Key',
  jsonb_build_object(
    'real_time_scanning', true,
    'archive_scanning', true,
    'advanced_heuristics', true,
    'max_file_size_mb', 128,
    'supported_formats', ARRAY['all']
  ),
  'https://cloudmersive.com/virus-api',
  true,
  true,
  128,
  60,
  800
),
(
  'virustotal',
  'VirusTotal',
  'https://www.virustotal.com/api/v3/files',
  false,
  true,
  'VirusTotal API Key',
  jsonb_build_object(
    'multi_engine_scanning', true,
    'threat_intelligence', true,
    'detailed_reports', true,
    'max_file_size_mb', 650,
    'engines_count', 70,
    'supported_formats', ARRAY['all']
  ),
  'https://developers.virustotal.com/reference',
  true,
  true,
  650,
  120,
  500
),
(
  'metadefender',
  'MetaDefender',
  'https://api.metadefender.com/v4/file',
  false,
  true,
  'MetaDefender API Key',
  jsonb_build_object(
    'multi_engine_scanning', true,
    'data_sanitization', true,
    'vulnerability_scanning', true,
    'max_file_size_mb', 140,
    'engines_count', 30,
    'supported_formats', ARRAY['all']
  ),
  'https://docs.opswat.com/mdcloud',
  true,
  true,
  140,
  90,
  500
),
(
  'custom',
  'Custom Endpoint',
  'https://your-antivirus-api.com/scan',
  false,
  false,
  'API Key (if required)',
  jsonb_build_object(
    'configurable', true,
    'custom_integration', true
  ),
  'https://your-docs-url.com',
  true,
  true,
  100,
  30,
  NULL
)
ON CONFLICT DO NOTHING;

-- Add comment
COMMENT ON TABLE antivirus_settings IS 'Multiple antivirus provider configurations';
COMMENT ON COLUMN antivirus_settings.provider IS 'Antivirus service provider identifier';
COMMENT ON COLUMN antivirus_settings.provider_features IS 'JSON object containing provider-specific features and capabilities';
COMMENT ON COLUMN antivirus_settings.monthly_quota IS 'Monthly scan quota (NULL for unlimited)';
