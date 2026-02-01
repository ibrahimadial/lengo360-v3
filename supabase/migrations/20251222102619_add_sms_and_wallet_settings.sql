/*
  # Add SMS and Wallet Settings Tables

  1. New Tables
    - `sms_settings` - SMS API configuration
    - `wallet_settings` - Apple/Google Wallet configuration

  2. Security
    - Disable RLS for portal admin access
*/

-- Create SMS Settings table
CREATE TABLE IF NOT EXISTS sms_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled boolean DEFAULT false,
  api_url text DEFAULT 'https://api.lengosms.com',
  api_key text DEFAULT '',
  sender_name text DEFAULT 'LENGO360',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Disable RLS for portal access
ALTER TABLE sms_settings DISABLE ROW LEVEL SECURITY;

-- Insert default SMS settings
INSERT INTO sms_settings (enabled, api_url, api_key, sender_name)
VALUES (false, 'https://api.lengosms.com', '', 'LENGO360')
ON CONFLICT DO NOTHING;

-- Create Wallet Settings table
CREATE TABLE IF NOT EXISTS wallet_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  apple_team_id text DEFAULT '',
  apple_pass_type_id text DEFAULT '',
  apple_certificate text DEFAULT '',
  google_issuer_id text DEFAULT '',
  google_api_key text DEFAULT '',
  is_apple_enabled boolean DEFAULT false,
  is_google_enabled boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Disable RLS for portal access
ALTER TABLE wallet_settings DISABLE ROW LEVEL SECURITY;

-- Insert default wallet settings
INSERT INTO wallet_settings (id) 
VALUES ('00000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;
