/*
  # Fix Quick SMS History Table Structure

  ## Summary
  The `quick_sms_history` table has the wrong structure. It was created with a structure
  intended for platform admins instead of company users. This migration fixes the table
  structure to match the expected schema.

  ## Changes
  1. Rename existing table to backup
  2. Create new `quick_sms_history` table with correct structure for companies:
     - `id` (uuid)
     - `company_id` (references companies)
     - `sent_by` (references auth.users)
     - `recipient_name` (text, nullable)
     - `recipient_phone` (text)
     - `message` (text)
     - `character_count` (integer)
     - `sms_count` (integer)
     - `status` (text: success/failed)
     - `error_message` (text, nullable)
     - `sent_at` (timestamptz)
     - `created_at` (timestamptz)

  ## Security
  - Enable RLS
  - Add policies for company users to view and insert their own company's SMS history
*/

-- Backup the existing table (which was for platform admins)
DROP TABLE IF EXISTS quick_sms_history_backup CASCADE;
ALTER TABLE IF EXISTS quick_sms_history RENAME TO quick_sms_history_backup;

-- Create the correct structure for company quick SMS history
CREATE TABLE IF NOT EXISTS quick_sms_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  sent_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  recipient_name text,
  recipient_phone text NOT NULL,
  message text NOT NULL,
  character_count integer DEFAULT 0,
  sms_count integer DEFAULT 1,
  status text DEFAULT 'success' CHECK (status IN ('success', 'failed')),
  error_message text,
  sent_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE quick_sms_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their company's quick SMS history"
  ON quick_sms_history
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert quick SMS history for their company"
  ON quick_sms_history
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_quick_sms_history_company_id ON quick_sms_history(company_id);
CREATE INDEX IF NOT EXISTS idx_quick_sms_history_sent_at ON quick_sms_history(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_quick_sms_history_sent_by ON quick_sms_history(sent_by);
