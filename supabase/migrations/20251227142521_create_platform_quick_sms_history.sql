/*
  # Create Platform Quick SMS History System

  1. New Tables
    - `platform_quick_sms_history`
      - `id` (uuid, primary key)
      - `admin_id` (uuid, references platform_admins)
      - `recipient_phone` (text) - numéro de téléphone
      - `message` (text) - contenu du SMS
      - `character_count` (integer) - nombre de caractères
      - `sms_count` (integer) - nombre de SMS
      - `status` (text) - success, failed
      - `error_message` (text, nullable)
      - `sent_at` (timestamp)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `platform_quick_sms_history` table
    - Service role has full access (for portal admins via edge functions)
*/

CREATE TABLE IF NOT EXISTS platform_quick_sms_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES platform_admins(id) ON DELETE SET NULL,
  recipient_phone text NOT NULL,
  message text NOT NULL,
  character_count integer DEFAULT 0,
  sms_count integer DEFAULT 1,
  status text DEFAULT 'success' CHECK (status IN ('success', 'failed')),
  error_message text,
  sent_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE platform_quick_sms_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role has full access to quick SMS history"
  ON platform_quick_sms_history
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_platform_quick_sms_history_admin_id ON platform_quick_sms_history(admin_id);
CREATE INDEX idx_platform_quick_sms_history_sent_at ON platform_quick_sms_history(sent_at DESC);
