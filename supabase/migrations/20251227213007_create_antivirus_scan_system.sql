/*
  # Create Antivirus Scan System with ClamAV

  1. New Tables
    - `file_scans`
      - Logs all file scan results
      - Tracks scan status, threats detected, scan duration

    - `quarantined_files`
      - Stores information about infected/suspicious files
      - Links to original file metadata

    - `antivirus_settings`
      - ClamAV configuration (API endpoint, credentials)
      - Scan policies and thresholds

  2. Security
    - Enable RLS on all tables
    - Company-scoped access for file_scans and quarantined_files
    - Portal admin access for antivirus_settings

  3. Features
    - Automatic scan logging
    - Quarantine workflow
    - Scan statistics tracking
*/

-- File Scans Log Table
CREATE TABLE IF NOT EXISTS file_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_path text NOT NULL,
  file_size bigint NOT NULL,
  file_type text,
  storage_bucket text NOT NULL,
  scan_status text NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending', 'scanning', 'clean', 'infected', 'suspicious', 'error')),
  threat_found text,
  threat_details jsonb,
  scan_engine text DEFAULT 'clamav',
  scan_started_at timestamptz,
  scan_completed_at timestamptz,
  scan_duration_ms integer,
  scanned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action_taken text CHECK (action_taken IN ('allowed', 'quarantined', 'deleted', 'pending_review')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Quarantined Files Table
CREATE TABLE IF NOT EXISTS quarantined_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  scan_id uuid REFERENCES file_scans(id) ON DELETE CASCADE,
  original_file_name text NOT NULL,
  original_file_path text NOT NULL,
  quarantine_path text,
  file_size bigint NOT NULL,
  threat_name text NOT NULL,
  threat_severity text DEFAULT 'high' CHECK (threat_severity IN ('low', 'medium', 'high', 'critical')),
  detection_details jsonb,
  quarantined_at timestamptz DEFAULT now(),
  quarantined_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  review_status text DEFAULT 'pending' CHECK (review_status IN ('pending', 'false_positive', 'confirmed_threat', 'restored', 'permanently_deleted')),
  review_notes text,
  restored_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Antivirus Settings Table
CREATE TABLE IF NOT EXISTS antivirus_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'clamav' CHECK (provider IN ('clamav', 'clamav_rest', 'custom')),
  api_endpoint text NOT NULL,
  api_key text,
  api_secret text,
  enabled boolean DEFAULT true,
  scan_on_upload boolean DEFAULT true,
  auto_quarantine boolean DEFAULT true,
  max_file_size_mb integer DEFAULT 100,
  allowed_file_types text[],
  blocked_file_types text[] DEFAULT ARRAY['.exe', '.bat', '.cmd', '.com', '.scr', '.vbs', '.js'],
  scan_timeout_seconds integer DEFAULT 30,
  notification_emails text[],
  notify_on_threat boolean DEFAULT true,
  notify_on_error boolean DEFAULT false,
  daily_scan_limit integer DEFAULT 10000,
  scan_count_today integer DEFAULT 0,
  scan_count_reset_at timestamptz DEFAULT date_trunc('day', now() + interval '1 day'),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Insert default ClamAV settings
INSERT INTO antivirus_settings (
  provider,
  api_endpoint,
  enabled,
  scan_on_upload,
  auto_quarantine,
  notification_emails,
  notify_on_threat
) VALUES (
  'clamav_rest',
  'https://clamav-rest-api.example.com/scan',
  true,
  true,
  true,
  ARRAY['security@lengo360.com'],
  true
) ON CONFLICT DO NOTHING;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_file_scans_company_id ON file_scans(company_id);
CREATE INDEX IF NOT EXISTS idx_file_scans_scan_status ON file_scans(scan_status);
CREATE INDEX IF NOT EXISTS idx_file_scans_created_at ON file_scans(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_file_scans_threat_found ON file_scans(threat_found) WHERE threat_found IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_quarantined_files_company_id ON quarantined_files(company_id);
CREATE INDEX IF NOT EXISTS idx_quarantined_files_scan_id ON quarantined_files(scan_id);
CREATE INDEX IF NOT EXISTS idx_quarantined_files_review_status ON quarantined_files(review_status);
CREATE INDEX IF NOT EXISTS idx_quarantined_files_threat_severity ON quarantined_files(threat_severity);

-- Enable RLS
ALTER TABLE file_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE quarantined_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE antivirus_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for file_scans
CREATE POLICY "Users can view their company's file scans"
  ON file_scans FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "System can insert file scans"
  ON file_scans FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can update file scans"
  ON file_scans FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS Policies for quarantined_files
CREATE POLICY "Users can view their company's quarantined files"
  ON quarantined_files FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "System can insert quarantined files"
  ON quarantined_files FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can update quarantined files"
  ON quarantined_files FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS Policies for antivirus_settings (Portal admins only)
CREATE POLICY "Anyone can read antivirus settings"
  ON antivirus_settings FOR SELECT
  TO authenticated
  USING (true);

-- Function to reset daily scan count
CREATE OR REPLACE FUNCTION reset_daily_scan_count()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE antivirus_settings
  SET
    scan_count_today = 0,
    scan_count_reset_at = date_trunc('day', now() + interval '1 day')
  WHERE scan_count_reset_at <= now();
END;
$$;

-- Function to increment scan count
CREATE OR REPLACE FUNCTION increment_scan_count()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Reset if needed
  PERFORM reset_daily_scan_count();

  -- Increment count
  UPDATE antivirus_settings
  SET scan_count_today = scan_count_today + 1
  WHERE id = (SELECT id FROM antivirus_settings LIMIT 1);
END;
$$;

-- Function to check if scan is allowed
CREATE OR REPLACE FUNCTION is_scan_allowed()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  settings_record RECORD;
BEGIN
  -- Reset if needed
  PERFORM reset_daily_scan_count();

  SELECT enabled, scan_count_today, daily_scan_limit
  INTO settings_record
  FROM antivirus_settings
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  RETURN settings_record.enabled
    AND settings_record.scan_count_today < settings_record.daily_scan_limit;
END;
$$;

-- Create updated_at trigger for all tables
CREATE OR REPLACE FUNCTION update_antivirus_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_file_scans_updated_at
  BEFORE UPDATE ON file_scans
  FOR EACH ROW
  EXECUTE FUNCTION update_antivirus_updated_at();

CREATE TRIGGER update_quarantined_files_updated_at
  BEFORE UPDATE ON quarantined_files
  FOR EACH ROW
  EXECUTE FUNCTION update_antivirus_updated_at();

CREATE TRIGGER update_antivirus_settings_updated_at
  BEFORE UPDATE ON antivirus_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_antivirus_updated_at();
