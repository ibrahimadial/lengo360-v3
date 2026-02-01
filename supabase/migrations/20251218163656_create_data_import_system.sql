/*
  # Create Data Import System

  1. New Tables
    - `data_imports`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key to companies)
      - `source_system` (text) - Odoo, Dolibarr, Sage, Other
      - `data_type` (text) - customers, products, invoices, quotes, suppliers, chart_of_accounts
      - `file_name` (text)
      - `total_rows` (integer)
      - `successful_rows` (integer)
      - `failed_rows` (integer)
      - `status` (text) - pending, processing, completed, failed
      - `error_log` (jsonb) - Details of errors
      - `import_summary` (jsonb) - Summary statistics
      - `imported_by` (uuid, foreign key to profiles)
      - `started_at` (timestamptz)
      - `completed_at` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `data_imports` table
    - Add policies for company members to manage their imports
*/

CREATE TABLE IF NOT EXISTS data_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  source_system text NOT NULL CHECK (source_system IN ('odoo', 'dolibarr', 'sage', 'other')),
  data_type text NOT NULL CHECK (data_type IN ('customers', 'products', 'services', 'invoices', 'quotes', 'suppliers', 'chart_of_accounts', 'payments')),
  file_name text NOT NULL,
  total_rows integer DEFAULT 0,
  successful_rows integer DEFAULT 0,
  failed_rows integer DEFAULT 0,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'partial')),
  error_log jsonb DEFAULT '[]'::jsonb,
  import_summary jsonb DEFAULT '{}'::jsonb,
  imported_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE data_imports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company imports"
  ON data_imports FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create imports for their company"
  ON data_imports FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update their company imports"
  ON data_imports FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their company imports"
  ON data_imports FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_data_imports_company_id ON data_imports(company_id);
CREATE INDEX IF NOT EXISTS idx_data_imports_status ON data_imports(status);
CREATE INDEX IF NOT EXISTS idx_data_imports_created_at ON data_imports(created_at DESC);
