/*
  # Create Time Tracking Integrations System

  1. New Tables
    - `time_tracking_integrations`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `provider` (text) - zkteco, suprema, hikvision, toggl, clockify
      - `provider_name` (text) - Display name
      - `api_endpoint` (text) - API URL
      - `api_key` (text) - Encrypted API key
      - `api_secret` (text) - Encrypted API secret (if needed)
      - `device_serial` (text) - For hardware devices
      - `sync_interval` (integer) - Minutes between syncs
      - `auto_sync` (boolean) - Enable automatic sync
      - `last_sync_at` (timestamptz) - Last successful sync
      - `is_active` (boolean) - Integration status
      - `settings` (jsonb) - Additional provider-specific settings
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `time_tracking_sync_logs`
      - `id` (uuid, primary key)
      - `integration_id` (uuid, references time_tracking_integrations)
      - `company_id` (uuid, references companies)
      - `sync_type` (text) - import, export
      - `status` (text) - success, error, partial
      - `records_processed` (integer)
      - `error_message` (text)
      - `sync_data` (jsonb) - Details of what was synced
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Add policies for company access
*/

-- Create time_tracking_integrations table
CREATE TABLE IF NOT EXISTS time_tracking_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  provider text NOT NULL CHECK (provider IN ('zkteco', 'suprema', 'hikvision', 'toggl', 'clockify')),
  provider_name text NOT NULL,
  api_endpoint text NOT NULL,
  api_key text,
  api_secret text,
  device_serial text,
  sync_interval integer DEFAULT 30,
  auto_sync boolean DEFAULT false,
  last_sync_at timestamptz,
  is_active boolean DEFAULT true,
  settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, provider)
);

-- Create time_tracking_sync_logs table
CREATE TABLE IF NOT EXISTS time_tracking_sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id uuid REFERENCES time_tracking_integrations(id) ON DELETE CASCADE NOT NULL,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  sync_type text NOT NULL CHECK (sync_type IN ('import', 'export')),
  status text NOT NULL CHECK (status IN ('success', 'error', 'partial')),
  records_processed integer DEFAULT 0,
  error_message text,
  sync_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_time_tracking_integrations_company ON time_tracking_integrations(company_id);
CREATE INDEX IF NOT EXISTS idx_time_tracking_integrations_provider ON time_tracking_integrations(provider);
CREATE INDEX IF NOT EXISTS idx_time_tracking_sync_logs_integration ON time_tracking_sync_logs(integration_id);
CREATE INDEX IF NOT EXISTS idx_time_tracking_sync_logs_company ON time_tracking_sync_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_time_tracking_sync_logs_created ON time_tracking_sync_logs(created_at DESC);

-- Enable RLS
ALTER TABLE time_tracking_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_tracking_sync_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for time_tracking_integrations
CREATE POLICY "Users can view own company integrations"
  ON time_tracking_integrations FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own company integrations"
  ON time_tracking_integrations FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company integrations"
  ON time_tracking_integrations FOR UPDATE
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

CREATE POLICY "Users can delete own company integrations"
  ON time_tracking_integrations FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- RLS Policies for time_tracking_sync_logs
CREATE POLICY "Users can view own company sync logs"
  ON time_tracking_sync_logs FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own company sync logs"
  ON time_tracking_sync_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create function to update updated_at
CREATE OR REPLACE FUNCTION update_time_tracking_integrations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER update_time_tracking_integrations_updated_at
  BEFORE UPDATE ON time_tracking_integrations
  FOR EACH ROW
  EXECUTE FUNCTION update_time_tracking_integrations_updated_at();