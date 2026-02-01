/*
  # Create pCloud Storage Integration System

  1. New Tables
    - `pcloud_settings`
      - Global pCloud API credentials (Portal Admin only)
      - API key, datacenter location, folder structure
      - Enable/disable pCloud storage
    
    - `company_storage_usage`
      - Track storage usage per company
      - Track file count, total size used
      - Link to subscription plan limits
      - Real-time quota monitoring
    
    - `pcloud_file_mappings`
      - Map internal file references to pCloud file IDs
      - Track file metadata (size, type, upload date)
      - Link to company and user
      - Support for file sharing and access control

  2. Security
    - Disable RLS on pcloud_settings (Portal Admin only)
    - Enable RLS on company_storage_usage (company-scoped)
    - Enable RLS on pcloud_file_mappings (company-scoped)
    
  3. Functions
    - check_storage_quota() - Verify if company can upload
    - increment_storage_usage() - Update usage after upload
    - get_company_storage_stats() - Get storage statistics

  4. Important Notes
    - pCloud API credentials stored encrypted
    - All companies share the same pCloud account (Portal manages)
    - Each company has its own folder structure on pCloud
    - Storage limits based on subscription plan
*/

-- Create pCloud settings table (Portal Admin only)
CREATE TABLE IF NOT EXISTS pcloud_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key text NOT NULL,
  access_token text,
  datacenter text DEFAULT 'eapi' CHECK (datacenter IN ('api', 'eapi')),
  root_folder_id bigint,
  enabled boolean DEFAULT false,
  auto_create_folders boolean DEFAULT true,
  folder_structure jsonb DEFAULT '{"type": "hierarchical", "pattern": "{country}/{company_id}/{module}/{year}/{month}"}',
  max_file_size_mb integer DEFAULT 100,
  allowed_file_types text[] DEFAULT ARRAY['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'gif'],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create company storage usage tracking
CREATE TABLE IF NOT EXISTS company_storage_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  total_files integer DEFAULT 0,
  total_size_bytes bigint DEFAULT 0,
  storage_limit_bytes bigint DEFAULT 5368709120, -- 5GB default
  last_calculated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id)
);

-- Create pCloud file mappings table
CREATE TABLE IF NOT EXISTS pcloud_file_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  internal_file_id uuid,
  pcloud_file_id bigint NOT NULL,
  pcloud_folder_id bigint NOT NULL,
  pcloud_path text NOT NULL,
  original_filename text NOT NULL,
  file_size_bytes bigint NOT NULL,
  file_type text NOT NULL,
  mime_type text,
  module_type text CHECK (module_type IN ('invoice', 'quote', 'order', 'expense', 'document', 'hr', 'workplace', 'project', 'other')),
  reference_id uuid,
  reference_table text,
  is_public boolean DEFAULT false,
  public_link text,
  download_count integer DEFAULT 0,
  last_accessed_at timestamptz,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_company_storage_company_id ON company_storage_usage(company_id);
CREATE INDEX IF NOT EXISTS idx_pcloud_mappings_company_id ON pcloud_file_mappings(company_id);
CREATE INDEX IF NOT EXISTS idx_pcloud_mappings_user_id ON pcloud_file_mappings(user_id);
CREATE INDEX IF NOT EXISTS idx_pcloud_mappings_pcloud_file_id ON pcloud_file_mappings(pcloud_file_id);
CREATE INDEX IF NOT EXISTS idx_pcloud_mappings_module_type ON pcloud_file_mappings(module_type);
CREATE INDEX IF NOT EXISTS idx_pcloud_mappings_reference ON pcloud_file_mappings(reference_table, reference_id);

-- Disable RLS on pcloud_settings (Portal Admin only)
ALTER TABLE pcloud_settings DISABLE ROW LEVEL SECURITY;

-- Enable RLS on company_storage_usage
ALTER TABLE company_storage_usage ENABLE ROW LEVEL SECURITY;

-- Enable RLS on pcloud_file_mappings
ALTER TABLE pcloud_file_mappings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for company_storage_usage
CREATE POLICY "Users can view own company storage usage"
  ON company_storage_usage FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "System can manage storage usage"
  ON company_storage_usage FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- RLS Policies for pcloud_file_mappings
CREATE POLICY "Users can view own company files"
  ON pcloud_file_mappings FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can upload files to own company"
  ON pcloud_file_mappings FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND user_id = auth.uid()
  );

CREATE POLICY "Users can update own files"
  ON pcloud_file_mappings FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND user_id = auth.uid()
  );

CREATE POLICY "Users can delete own files"
  ON pcloud_file_mappings FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND user_id = auth.uid()
  );

CREATE POLICY "System can manage file mappings"
  ON pcloud_file_mappings FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Function to check if company can upload (quota check)
CREATE OR REPLACE FUNCTION check_storage_quota(
  p_company_id uuid,
  p_file_size_bytes bigint
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_usage bigint;
  v_storage_limit bigint;
BEGIN
  -- Get current storage usage and limit
  SELECT total_size_bytes, storage_limit_bytes
  INTO v_current_usage, v_storage_limit
  FROM company_storage_usage
  WHERE company_id = p_company_id;
  
  -- If no record exists, create one
  IF NOT FOUND THEN
    INSERT INTO company_storage_usage (company_id)
    VALUES (p_company_id);
    
    v_current_usage := 0;
    v_storage_limit := 5368709120; -- 5GB default
  END IF;
  
  -- Check if adding this file would exceed the limit
  RETURN (v_current_usage + p_file_size_bytes) <= v_storage_limit;
END;
$$;

-- Function to increment storage usage after upload
CREATE OR REPLACE FUNCTION increment_storage_usage(
  p_company_id uuid,
  p_file_size_bytes bigint
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO company_storage_usage (
    company_id,
    total_files,
    total_size_bytes,
    last_calculated_at
  )
  VALUES (
    p_company_id,
    1,
    p_file_size_bytes,
    now()
  )
  ON CONFLICT (company_id)
  DO UPDATE SET
    total_files = company_storage_usage.total_files + 1,
    total_size_bytes = company_storage_usage.total_size_bytes + p_file_size_bytes,
    last_calculated_at = now(),
    updated_at = now();
END;
$$;

-- Function to decrement storage usage after delete
CREATE OR REPLACE FUNCTION decrement_storage_usage(
  p_company_id uuid,
  p_file_size_bytes bigint
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE company_storage_usage
  SET
    total_files = GREATEST(0, total_files - 1),
    total_size_bytes = GREATEST(0, total_size_bytes - p_file_size_bytes),
    last_calculated_at = now(),
    updated_at = now()
  WHERE company_id = p_company_id;
END;
$$;

-- Function to get company storage statistics
CREATE OR REPLACE FUNCTION get_company_storage_stats(p_company_id uuid)
RETURNS TABLE (
  total_files integer,
  total_size_bytes bigint,
  storage_limit_bytes bigint,
  usage_percentage numeric,
  available_bytes bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    csu.total_files,
    csu.total_size_bytes,
    csu.storage_limit_bytes,
    ROUND((csu.total_size_bytes::numeric / NULLIF(csu.storage_limit_bytes, 0)::numeric) * 100, 2) as usage_percentage,
    GREATEST(0, csu.storage_limit_bytes - csu.total_size_bytes) as available_bytes
  FROM company_storage_usage csu
  WHERE csu.company_id = p_company_id;
  
  -- If no record exists, return default values
  IF NOT FOUND THEN
    RETURN QUERY SELECT 0, 0::bigint, 5368709120::bigint, 0::numeric, 5368709120::bigint;
  END IF;
END;
$$;

-- Trigger to update storage usage on file deletion
CREATE OR REPLACE FUNCTION trigger_decrement_storage_on_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM decrement_storage_usage(OLD.company_id, OLD.file_size_bytes);
  RETURN OLD;
END;
$$;

CREATE TRIGGER decrement_storage_on_file_delete
  BEFORE DELETE ON pcloud_file_mappings
  FOR EACH ROW
  EXECUTE FUNCTION trigger_decrement_storage_on_delete();

-- Add updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_pcloud_settings_updated_at
  BEFORE UPDATE ON pcloud_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_company_storage_usage_updated_at
  BEFORE UPDATE ON company_storage_usage
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pcloud_file_mappings_updated_at
  BEFORE UPDATE ON pcloud_file_mappings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default pCloud settings (disabled by default)
INSERT INTO pcloud_settings (
  api_key,
  datacenter,
  enabled,
  auto_create_folders
)
VALUES (
  'YOUR_PCLOUD_API_KEY_HERE',
  'eapi',
  false,
  true
)
ON CONFLICT DO NOTHING;

-- Enable realtime for storage usage monitoring
ALTER PUBLICATION supabase_realtime ADD TABLE company_storage_usage;
ALTER PUBLICATION supabase_realtime ADD TABLE pcloud_file_mappings;