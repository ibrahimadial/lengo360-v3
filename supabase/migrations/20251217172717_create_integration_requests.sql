/*
  # Create Integration Requests System

  1. New Tables
    - `integration_requests`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `user_id` (uuid, references profiles)
      - `integration_name` (text) - Name of requested integration
      - `description` (text) - Detailed description of the need
      - `use_case` (text) - How they plan to use it
      - `priority` (text) - low, medium, high, critical
      - `status` (text) - pending, under_review, planned, in_development, completed, rejected
      - `admin_notes` (text) - Internal notes from admins
      - `votes` (integer) - Number of votes/support
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `integration_requests` table
    - Users can create requests for their company
    - Users can view their company's requests
    - Platform admins can view and manage all requests
*/

CREATE TABLE IF NOT EXISTS integration_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  integration_name text NOT NULL,
  description text NOT NULL,
  use_case text,
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'planned', 'in_development', 'completed', 'rejected')),
  admin_notes text,
  votes integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE integration_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create integration requests for their company"
  ON integration_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can view their company's integration requests"
  ON integration_requests FOR SELECT
  TO authenticated
  USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can update their own integration requests"
  ON integration_requests FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
  )
  WITH CHECK (
    user_id = auth.uid()
  );

CREATE POLICY "Platform admins can view all integration requests"
  ON integration_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can update all integration requests"
  ON integration_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can delete integration requests"
  ON integration_requests FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_integration_requests_company ON integration_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_integration_requests_user ON integration_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_integration_requests_status ON integration_requests(status);
