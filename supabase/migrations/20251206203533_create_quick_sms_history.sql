/*
  # Create Quick SMS History System

  1. New Tables
    - `quick_sms_history`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `sent_by` (uuid, references auth.users)
      - `recipient_name` (text, nullable) - nom du client si sélectionné
      - `recipient_phone` (text) - numéro de téléphone complet
      - `message` (text) - contenu du SMS
      - `character_count` (integer) - nombre de caractères
      - `sms_count` (integer) - nombre de SMS
      - `status` (text) - success, failed
      - `error_message` (text, nullable)
      - `sent_at` (timestamp)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `quick_sms_history` table
    - Add policies for company users to view their own company's history
*/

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

ALTER TABLE quick_sms_history ENABLE ROW LEVEL SECURITY;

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

CREATE INDEX idx_quick_sms_history_company_id ON quick_sms_history(company_id);
CREATE INDEX idx_quick_sms_history_sent_at ON quick_sms_history(sent_at DESC);