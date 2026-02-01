/*
  # Create Settings Tables

  1. New Tables
    - `company_settings`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `company_name` (text)
      - `legal_name` (text)
      - `registration_number` (text)
      - `tax_id` (text)
      - `vat_number` (text)
      - `address` (text)
      - `city` (text)
      - `postal_code` (text)
      - `country` (text)
      - `phone` (text)
      - `email` (text)
      - `website` (text)
      - `logo_url` (text)
      - `currency` (text)
      - `language` (text)
      - `timezone` (text)
      - `fiscal_year_start` (text)
      - `date_format` (text)
      - `time_format` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `payment_settings`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `stripe_enabled` (boolean)
      - `stripe_public_key` (text)
      - `stripe_secret_key` (text)
      - `paypal_enabled` (boolean)
      - `paypal_client_id` (text)
      - `paypal_client_secret` (text)
      - `orange_money_enabled` (boolean)
      - `orange_money_merchant_id` (text)
      - `orange_money_api_key` (text)
      - `mtn_momo_enabled` (boolean)
      - `mtn_momo_api_key` (text)
      - `mtn_momo_api_user` (text)
      - `wave_enabled` (boolean)
      - `wave_api_key` (text)
      - `default_payment_method` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `email_settings`
      - `id` (uuid, primary key)
      - `company_id` (uuid, foreign key)
      - `smtp_host` (text)
      - `smtp_port` (integer)
      - `smtp_username` (text)
      - `smtp_password` (text)
      - `smtp_encryption` (text)
      - `from_email` (text)
      - `from_name` (text)
      - `reply_to` (text)
      - `is_active` (boolean)
      - `provider` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their company settings
*/

CREATE TABLE IF NOT EXISTS company_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE UNIQUE NOT NULL,
  company_name text,
  legal_name text,
  registration_number text,
  tax_id text,
  vat_number text,
  address text,
  city text,
  postal_code text,
  country text DEFAULT 'Guinée',
  phone text,
  email text,
  website text,
  logo_url text,
  currency text DEFAULT 'GNF',
  language text DEFAULT 'fr',
  timezone text DEFAULT 'Africa/Conakry',
  fiscal_year_start text DEFAULT '01-01',
  date_format text DEFAULT 'DD/MM/YYYY',
  time_format text DEFAULT '24h',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payment_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE UNIQUE NOT NULL,
  stripe_enabled boolean DEFAULT false,
  stripe_public_key text,
  stripe_secret_key text,
  paypal_enabled boolean DEFAULT false,
  paypal_client_id text,
  paypal_client_secret text,
  orange_money_enabled boolean DEFAULT false,
  orange_money_merchant_id text,
  orange_money_api_key text,
  mtn_momo_enabled boolean DEFAULT false,
  mtn_momo_api_key text,
  mtn_momo_api_user text,
  wave_enabled boolean DEFAULT false,
  wave_api_key text,
  default_payment_method text DEFAULT 'cash',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS email_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE UNIQUE NOT NULL,
  smtp_host text,
  smtp_port integer DEFAULT 587,
  smtp_username text,
  smtp_password text,
  smtp_encryption text DEFAULT 'tls',
  from_email text,
  from_name text,
  reply_to text,
  is_active boolean DEFAULT false,
  provider text DEFAULT 'custom',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company settings"
  ON company_settings FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own company settings"
  ON company_settings FOR UPDATE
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

CREATE POLICY "Users can insert own company settings"
  ON company_settings FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view own payment settings"
  ON payment_settings FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own payment settings"
  ON payment_settings FOR UPDATE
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

CREATE POLICY "Users can insert own payment settings"
  ON payment_settings FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view own email settings"
  ON email_settings FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update own email settings"
  ON email_settings FOR UPDATE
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

CREATE POLICY "Users can insert own email settings"
  ON email_settings FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );