/*
  # Add Bitdefender Cloud and Wazuh Antivirus Providers

  1. Changes
    - Add bitdefender_cloud to provider enum
    - Add wazuh to provider enum
    - Insert default configurations for both providers

  2. New Providers
    - Bitdefender Cloud: Enterprise antivirus with advanced threat detection
    - Wazuh: Open-source security monitoring with malware detection

  3. Features
    - Bitdefender Cloud: Real-time scanning, behavioral analysis, ransomware protection
    - Wazuh: File integrity monitoring, malware detection, threat intelligence
*/

-- Drop existing constraint
ALTER TABLE antivirus_settings
DROP CONSTRAINT IF EXISTS antivirus_settings_provider_check;

-- Add new provider constraint with bitdefender_cloud and wazuh
ALTER TABLE antivirus_settings
ADD CONSTRAINT antivirus_settings_provider_check
CHECK (provider IN (
  'clamav_rest',
  'clamav_cloud',
  'cloudmersive',
  'virustotal',
  'metadefender',
  'bitdefender_cloud',
  'wazuh',
  'custom'
));

-- Insert Bitdefender Cloud configuration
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
  monthly_quota,
  cost_per_scan,
  notification_emails,
  notify_on_threat
) VALUES (
  'bitdefender_cloud',
  'Bitdefender Cloud',
  'https://cloud.gravityzone.bitdefender.com/api/v1/scan',
  false,
  true,
  'Bitdefender API Key',
  jsonb_build_object(
    'real_time_scanning', true,
    'behavioral_analysis', true,
    'ransomware_protection', true,
    'advanced_threat_detection', true,
    'sandbox_analysis', true,
    'machine_learning', true,
    'zero_day_detection', true,
    'max_file_size_mb', 200,
    'engines_count', 1,
    'detection_rate', '99.9%',
    'supported_formats', ARRAY['all']
  ),
  'https://www.bitdefender.com/business/support/en/77209-128270-gravityzone-api.html',
  true,
  true,
  200,
  60,
  1000,
  0.001,
  ARRAY[]::text[],
  true
);

-- Insert Wazuh configuration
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
  monthly_quota,
  cost_per_scan,
  notification_emails,
  notify_on_threat
) VALUES (
  'wazuh',
  'Wazuh Security Platform',
  'https://your-wazuh-instance.com/api/scan',
  false,
  true,
  'Wazuh API Token',
  jsonb_build_object(
    'file_integrity_monitoring', true,
    'malware_detection', true,
    'rootkit_detection', true,
    'vulnerability_detection', true,
    'threat_intelligence', true,
    'log_analysis', true,
    'compliance_monitoring', true,
    'incident_response', true,
    'integrated_clamav', true,
    'integrated_virustotal', true,
    'max_file_size_mb', 100,
    'open_source', true,
    'supported_formats', ARRAY['all']
  ),
  'https://documentation.wazuh.com/current/user-manual/capabilities/malware-detection/index.html',
  true,
  true,
  100,
  45,
  NULL,
  0,
  ARRAY[]::text[],
  true
);

-- Add index on provider for faster lookups
CREATE INDEX IF NOT EXISTS idx_antivirus_settings_provider ON antivirus_settings(provider);

-- Add index on enabled status
CREATE INDEX IF NOT EXISTS idx_antivirus_settings_enabled ON antivirus_settings(enabled) WHERE enabled = true;

-- Update comments
COMMENT ON CONSTRAINT antivirus_settings_provider_check ON antivirus_settings IS 'Supported antivirus providers: ClamAV (REST/Cloud), Cloudmersive, VirusTotal, MetaDefender, Bitdefender Cloud, Wazuh, Custom';

-- Add helpful note
COMMENT ON TABLE antivirus_settings IS 'Multiple antivirus provider configurations including enterprise solutions (Bitdefender Cloud) and open-source security platforms (Wazuh)';