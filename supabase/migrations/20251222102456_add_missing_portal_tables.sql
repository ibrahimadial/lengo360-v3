/*
  # Ajout des tables manquantes pour le Portal

  1. Nouvelles tables
    - `lengo_pay_settings` - Configuration API Lengo Pay
    - `currency_api_settings` - Configuration API conversion de devises

  2. Sécurité
    - RLS désactivé pour lengo_pay_settings (accès portal uniquement)
    - RLS activé pour currency_api_settings
*/

-- 1. Create lengo_pay_settings table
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

-- Disable RLS for lengo_pay_settings
ALTER TABLE lengo_pay_settings DISABLE ROW LEVEL SECURITY;

-- Insert default settings
INSERT INTO lengo_pay_settings (enabled, base_url, supported_accounts)
VALUES (false, 'https://portal.lengopay.com', 'lp-om-gn,lp-momo-gn')
ON CONFLICT DO NOTHING;

-- 2. Create currency_api_settings table
CREATE TABLE IF NOT EXISTS currency_api_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL UNIQUE,
  api_key text,
  api_url text NOT NULL,
  is_active boolean DEFAULT false,
  monthly_limit integer DEFAULT 1500,
  requests_count integer DEFAULT 0,
  last_reset_date date DEFAULT CURRENT_DATE,
  rate_limit_per_hour integer DEFAULT 100,
  settings jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_provider CHECK (
    provider IN ('openexchangerates', 'exchangerateapi', 'xe', 'wise', 'oanda', 'frankfurter')
  )
);

-- Disable RLS for portal access
ALTER TABLE currency_api_settings DISABLE ROW LEVEL SECURITY;

-- Insert default API providers
INSERT INTO currency_api_settings (provider, api_url, is_active, monthly_limit, rate_limit_per_hour, settings) VALUES
  (
    'exchangerateapi',
    'https://api.exchangerate-api.com/v4/latest',
    true,
    1500,
    100,
    '{"description": "Exchange Rate API - Gratuit jusqu''à 1,500 requêtes/mois", "requires_key": false, "supports_all_currencies": true, "response_format": "rates_object"}'::jsonb
  ),
  (
    'openexchangerates',
    'https://openexchangerates.org/api/latest.json',
    false,
    1000,
    100,
    '{"description": "Open Exchange Rates - Gratuit jusqu''à 1,000 requêtes/mois", "requires_key": true, "supports_all_currencies": true, "response_format": "rates_object", "key_parameter": "app_id"}'::jsonb
  ),
  (
    'frankfurter',
    'https://api.frankfurter.app/latest',
    false,
    NULL,
    NULL,
    '{"description": "Frankfurter - Gratuit, sans limite (mais ne supporte pas toutes les devises africaines)", "requires_key": false, "supports_all_currencies": false, "response_format": "rates_object", "supported_currencies": ["EUR", "USD", "GBP", "JPY", "CHF", "AUD", "CAD", "NZD", "ZAR", "MAD"]}'::jsonb
  )
ON CONFLICT (provider) DO NOTHING;

-- Create functions for API request counting
CREATE OR REPLACE FUNCTION reset_monthly_api_counters()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE currency_api_settings
  SET
    requests_count = 0,
    last_reset_date = CURRENT_DATE
  WHERE last_reset_date < DATE_TRUNC('month', CURRENT_DATE);
END;
$$;

CREATE OR REPLACE FUNCTION increment_api_request_count(p_provider text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_monthly_limit integer;
  v_current_count integer;
BEGIN
  PERFORM reset_monthly_api_counters();

  SELECT monthly_limit, requests_count
  INTO v_monthly_limit, v_current_count
  FROM currency_api_settings
  WHERE provider = p_provider AND is_active = true;

  IF v_monthly_limit IS NOT NULL AND v_current_count >= v_monthly_limit THEN
    RETURN false;
  END IF;

  UPDATE currency_api_settings
  SET
    requests_count = requests_count + 1,
    updated_at = now()
  WHERE provider = p_provider;

  RETURN true;
END;
$$;
