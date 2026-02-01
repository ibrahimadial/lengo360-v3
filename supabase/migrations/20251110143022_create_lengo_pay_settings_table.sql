/*
  # Create Lengo Pay Settings Table

  1. New Tables
    - `lengo_pay_settings`
      - `id` (uuid, primary key)
      - `enabled` (boolean) - Active ou désactive Lengo Pay
      - `license_key` (text) - Clé de licence pour l'authentification Basic Auth
      - `site_id` (text) - ID unique du site sur Lengo Pay
      - `base_url` (text) - URL de base de l'API (https://portal.lengopay.com)
      - `callback_url` (text) - URL de callback HTTPS pour les notifications
      - `supported_accounts` (text) - Types de comptes supportés (lp-om-gn, lp-momo-gn)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `lengo_pay_settings` table
    - Add policies for authenticated users

  3. Important Notes
    - Cette table stocke la configuration de l'API Lengo Pay
    - Basée sur la documentation officielle: https://documentation.lengopay.com
    - Authentication: Basic Auth avec License Key
    - Base URL: https://portal.lengopay.com
    - Endpoints: /api/v2/payments, /api/v2/cashin/request, /api/v2/transaction/status
    - Callback: Doit être HTTPS, reçoit pay_id, status, amount, message, account
    - Devise: GNF (Franc Guinéen)
*/

-- Create lengo_pay_settings table
CREATE TABLE IF NOT EXISTS lengo_pay_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled boolean DEFAULT false,
  license_key text,
  site_id text,
  base_url text DEFAULT 'https://portal.lengopay.com',
  callback_url text,
  supported_accounts text DEFAULT 'lp-om-gn,lp-momo-gn',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE lengo_pay_settings ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view settings
CREATE POLICY "Authenticated users can view lengo pay settings"
  ON lengo_pay_settings
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated users can insert settings
CREATE POLICY "Authenticated users can insert lengo pay settings"
  ON lengo_pay_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Policy: Authenticated users can update settings
CREATE POLICY "Authenticated users can update lengo pay settings"
  ON lengo_pay_settings
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_lengo_pay_settings_enabled ON lengo_pay_settings(enabled);

-- Insert default settings
INSERT INTO lengo_pay_settings (enabled, base_url, supported_accounts)
VALUES (false, 'https://portal.lengopay.com', 'lp-om-gn,lp-momo-gn')
ON CONFLICT DO NOTHING;
