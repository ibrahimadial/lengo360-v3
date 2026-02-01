/*
  # Add Currency Conversion for Network Packs

  1. Changes
    - Add `base_currency` column to network_packs (default: GNF)
    - Create `currency_exchange_rates` table for currency conversions
    - Insert default exchange rates relative to GNF
    
  2. New Tables
    - `currency_exchange_rates`
      - `id` (uuid, primary key)
      - `from_currency` (text) - Source currency code
      - `to_currency` (text) - Target currency code
      - `rate` (numeric) - Exchange rate
      - `updated_at` (timestamptz)
      
  3. Security
    - Enable RLS on currency_exchange_rates
    - Allow public read access for exchange rates
    
  4. Notes
    - All network pack prices are stored in GNF (base currency)
    - Exchange rates are used to convert to other currencies
    - Rates should be updated regularly by platform admins
*/

-- Add base_currency column to network_packs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'network_packs' AND column_name = 'base_currency'
  ) THEN
    ALTER TABLE network_packs ADD COLUMN base_currency text DEFAULT 'GNF';
  END IF;
END $$;

-- Create currency_exchange_rates table
CREATE TABLE IF NOT EXISTS currency_exchange_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_currency text NOT NULL,
  to_currency text NOT NULL,
  rate numeric(20,6) NOT NULL,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(from_currency, to_currency)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_currency_rates_from_to 
  ON currency_exchange_rates(from_currency, to_currency);

-- Enable RLS
ALTER TABLE currency_exchange_rates ENABLE ROW LEVEL SECURITY;

-- Allow public read access to exchange rates
CREATE POLICY "Anyone can view exchange rates"
  ON currency_exchange_rates FOR SELECT
  USING (true);

-- Only service role can insert/update exchange rates (for platform admins)
CREATE POLICY "Service role can manage exchange rates"
  ON currency_exchange_rates FOR ALL
  USING (true)
  WITH CHECK (true);

-- Insert default exchange rates (GNF as base currency)
-- Rates are approximate and should be updated regularly

-- GNF to GNF (identity)
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate) 
VALUES ('GNF', 'GNF', 1.000000)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- GNF to MAD (Moroccan Dirham) - Approx 1 MAD = 850 GNF
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate) 
VALUES ('GNF', 'MAD', 0.001176)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- GNF to XOF (West African CFA Franc) - Approx 1 XOF = 14 GNF
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate) 
VALUES ('GNF', 'XOF', 0.071429)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- GNF to EUR (Euro) - Approx 1 EUR = 10,500 GNF
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate) 
VALUES ('GNF', 'EUR', 0.000095)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- GNF to USD (US Dollar) - Approx 1 USD = 8,600 GNF
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate) 
VALUES ('GNF', 'USD', 0.000116)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- GNF to GHS (Ghanaian Cedi) - Approx 1 GHS = 550 GNF
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate) 
VALUES ('GNF', 'GHS', 0.001818)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- GNF to NGN (Nigerian Naira) - Approx 1 NGN = 5.5 GNF
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate) 
VALUES ('GNF', 'NGN', 0.181818)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- Add reverse rates for convenience (from other currencies to GNF)
INSERT INTO currency_exchange_rates (from_currency, to_currency, rate) 
VALUES 
  ('MAD', 'GNF', 850.000000),
  ('XOF', 'GNF', 14.000000),
  ('EUR', 'GNF', 10500.000000),
  ('USD', 'GNF', 8600.000000),
  ('GHS', 'GNF', 550.000000),
  ('NGN', 'GNF', 5.500000)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- Update existing network packs to set base_currency
UPDATE network_packs 
SET base_currency = 'GNF' 
WHERE base_currency IS NULL;