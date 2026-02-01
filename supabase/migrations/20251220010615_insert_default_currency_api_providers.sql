/*
  # Insertion des fournisseurs d'API de conversion de devises par défaut

  1. Données à insérer
    - Exchange Rate API (actif par défaut, gratuit)
    - Open Exchange Rates (nécessite une clé)
    - Frankfurter (gratuit, limité à certaines devises)
    - XE Currency Data API (premium)
    - Wise/TransferWise API (taux réels)
    - OANDA Rates API (professionnel)

  2. Notes importantes
    - Utilise ON CONFLICT DO NOTHING pour éviter les doublons
    - Exchange Rate API est activé par défaut
    - Les autres fournisseurs doivent être configurés manuellement
*/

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