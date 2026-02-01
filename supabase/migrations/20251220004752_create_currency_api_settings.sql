/*
  # Système de gestion des API de conversion de devises

  1. Nouvelle table
    - `currency_api_settings`
      - `id` (uuid, primary key)
      - `provider` (text) - Nom du fournisseur (openexchangerates, exchangerateapi, xe, wise, oanda)
      - `api_key` (text) - Clé API cryptée
      - `api_url` (text) - URL de base de l'API
      - `is_active` (boolean) - Si ce fournisseur est actif
      - `monthly_limit` (integer) - Limite mensuelle de requêtes
      - `requests_count` (integer) - Nombre de requêtes ce mois-ci
      - `last_reset_date` (date) - Date du dernier reset du compteur
      - `rate_limit_per_hour` (integer) - Limite par heure
      - `settings` (jsonb) - Paramètres spécifiques au fournisseur
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Sécurité
    - Désactiver RLS (accès géré par le portail admin)
    - Seuls les admins du portail peuvent y accéder
*/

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

ALTER TABLE currency_api_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Portal admins can manage currency API settings"
  ON currency_api_settings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

INSERT INTO currency_api_settings (provider, api_url, is_active, monthly_limit, rate_limit_per_hour, settings) VALUES
  (
    'exchangerateapi',
    'https://api.exchangerate-api.com/v4/latest',
    true,
    1500,
    100,
    '{
      "description": "Exchange Rate API - Gratuit jusqu''à 1,500 requêtes/mois",
      "requires_key": false,
      "supports_all_currencies": true,
      "response_format": "rates_object"
    }'::jsonb
  ),
  (
    'openexchangerates',
    'https://openexchangerates.org/api/latest.json',
    false,
    1000,
    100,
    '{
      "description": "Open Exchange Rates - Gratuit jusqu''à 1,000 requêtes/mois",
      "requires_key": true,
      "supports_all_currencies": true,
      "response_format": "rates_object",
      "key_parameter": "app_id"
    }'::jsonb
  ),
  (
    'frankfurter',
    'https://api.frankfurter.app/latest',
    false,
    NULL,
    NULL,
    '{
      "description": "Frankfurter - Gratuit, sans limite (mais ne supporte pas toutes les devises africaines)",
      "requires_key": false,
      "supports_all_currencies": false,
      "response_format": "rates_object",
      "supported_currencies": ["EUR", "USD", "GBP", "JPY", "CHF", "AUD", "CAD", "NZD", "ZAR", "MAD"]
    }'::jsonb
  ),
  (
    'xe',
    'https://xecdapi.xe.com/v1/convert_from',
    false,
    100000,
    1000,
    '{
      "description": "XE Currency Data API - Service premium, haute fiabilité",
      "requires_key": true,
      "supports_all_currencies": true,
      "response_format": "to_object",
      "authentication": "basic"
    }'::jsonb
  ),
  (
    'wise',
    'https://api.wise.com/v1/rates',
    false,
    NULL,
    NULL,
    '{
      "description": "Wise (TransferWise) API - Taux de change réels",
      "requires_key": true,
      "supports_all_currencies": true,
      "response_format": "custom",
      "authentication": "bearer"
    }'::jsonb
  ),
  (
    'oanda',
    'https://www1.oanda.com/rates/api/v2/rates',
    false,
    NULL,
    NULL,
    '{
      "description": "OANDA Rates API - Service professionnel",
      "requires_key": true,
      "supports_all_currencies": true,
      "response_format": "quotes_array",
      "authentication": "bearer"
    }'::jsonb
  )
ON CONFLICT (provider) DO NOTHING;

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

CREATE OR REPLACE FUNCTION update_currency_api_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER currency_api_settings_updated_at
  BEFORE UPDATE ON currency_api_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_currency_api_settings_updated_at();
