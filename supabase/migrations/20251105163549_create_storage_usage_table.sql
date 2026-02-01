/*
  # Create Storage Usage Tracking Table

  1. New Tables
    - `storage_usage`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `total_used_bytes` (bigint) - Total storage used in bytes
      - `total_limit_bytes` (bigint) - Total storage limit (10GB default)
      - `file_count` (integer) - Total number of files
      - `last_updated` (timestamptz) - Last update timestamp
      - `created_at` (timestamptz)
      
  2. Security
    - Enable RLS on `storage_usage` table
    - Add policies for company members to read their company's storage usage
    - Add policies for authenticated users to update their company's storage usage
*/

CREATE TABLE IF NOT EXISTS storage_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE UNIQUE NOT NULL,
  total_used_bytes bigint DEFAULT 0 NOT NULL,
  total_limit_bytes bigint DEFAULT 10737418240 NOT NULL,
  file_count integer DEFAULT 0 NOT NULL,
  last_updated timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE storage_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company storage usage"
  ON storage_usage
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company storage usage"
  ON storage_usage
  FOR UPDATE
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

CREATE POLICY "Users can insert their company storage usage"
  ON storage_usage
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_storage_usage_company_id ON storage_usage(company_id);