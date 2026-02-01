/*
  # Create SMS Settings Table

  1. New Tables
    - `sms_settings`
      - `id` (uuid, primary key)
      - `enabled` (boolean) - Whether SMS functionality is enabled
      - `api_url` (text) - SMS API endpoint URL
      - `api_key` (text) - API authentication key
      - `sender_name` (text) - SMS sender name/ID
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `sms_settings` table
    - No policies needed as this is managed by service role only
*/

CREATE TABLE IF NOT EXISTS sms_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled boolean DEFAULT false,
  api_url text DEFAULT 'https://api.lengosms.com',
  api_key text DEFAULT '',
  sender_name text DEFAULT 'LENGO360',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sms_settings ENABLE ROW LEVEL SECURITY;

-- Insert default settings
INSERT INTO sms_settings (enabled, api_url, api_key, sender_name)
VALUES (false, 'https://api.lengosms.com', '', 'LENGO360')
ON CONFLICT DO NOTHING;
