/*
  # Add Buy/Sell Rates System for Currency Conversion

  1. Changes
    - Add `buy_rate` and `sell_rate` columns to currency_exchange_rates table
    - Add `use_separate_rates` option to platform_settings
    - Add `rate_type` column to specify which rate to use by default
    - Update existing data to populate both buy and sell rates

  2. Modified Tables
    - `currency_exchange_rates`
      - `buy_rate` (numeric) - Rate for buying foreign currency (higher, less favorable)
      - `sell_rate` (numeric) - Rate for selling foreign currency (lower, more favorable)
      - `spread_percentage` (numeric) - Bank spread percentage (default 2%)
      - Keep existing `rate` column as mid-market rate

    - `platform_settings`
      - `use_separate_rates` (boolean) - Enable/disable buy/sell rate distinction
      - `default_rate_type` (text) - 'buy', 'sell', or 'mid' (default for different operations)

  3. Notes
    - Buy rate: Used when company pays expenses (buying foreign currency)
    - Sell rate: Used when company receives payments (selling foreign currency)
    - Mid rate: Average market rate (current behavior)
    - Spread: Typically 1-3% for bank transactions
*/

-- Add new columns to currency_exchange_rates
ALTER TABLE currency_exchange_rates
ADD COLUMN IF NOT EXISTS buy_rate numeric(20,6),
ADD COLUMN IF NOT EXISTS sell_rate numeric(20,6),
ADD COLUMN IF NOT EXISTS spread_percentage numeric(5,2) DEFAULT 2.00;

-- Add currency rate settings to platform_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'use_separate_rates'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN use_separate_rates boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'default_rate_type'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN default_rate_type text DEFAULT 'mid' CHECK (default_rate_type IN ('buy', 'sell', 'mid'));
  END IF;
END $$;

-- Function to calculate buy and sell rates from mid-market rate with spread
CREATE OR REPLACE FUNCTION calculate_rates_with_spread(
  mid_rate numeric,
  spread_pct numeric DEFAULT 2.00
) RETURNS TABLE(buy_rate numeric, sell_rate numeric) AS $$
BEGIN
  -- Buy rate = mid rate + spread (less favorable, you pay more)
  -- Sell rate = mid rate - spread (less favorable, you receive less)
  RETURN QUERY
  SELECT
    ROUND((mid_rate * (1 + spread_pct / 100))::numeric, 6) as buy_rate,
    ROUND((mid_rate * (1 - spread_pct / 100))::numeric, 6) as sell_rate;
END;
$$ LANGUAGE plpgsql;

-- Update existing records to add buy and sell rates based on mid-market rate
UPDATE currency_exchange_rates
SET
  buy_rate = (SELECT buy_rate FROM calculate_rates_with_spread(rate, 2.00)),
  sell_rate = (SELECT sell_rate FROM calculate_rates_with_spread(rate, 2.00)),
  spread_percentage = 2.00
WHERE buy_rate IS NULL OR sell_rate IS NULL;

-- Create function to auto-calculate rates when mid rate is updated
CREATE OR REPLACE FUNCTION auto_calculate_buy_sell_rates()
RETURNS TRIGGER AS $$
BEGIN
  -- If only mid rate is provided, calculate buy and sell rates
  IF NEW.rate IS NOT NULL AND (NEW.buy_rate IS NULL OR NEW.sell_rate IS NULL) THEN
    SELECT br, sr INTO NEW.buy_rate, NEW.sell_rate
    FROM calculate_rates_with_spread(NEW.rate, COALESCE(NEW.spread_percentage, 2.00)) AS (br numeric, sr numeric);
  END IF;

  -- Update timestamp
  NEW.updated_at = now();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic rate calculation
DROP TRIGGER IF EXISTS trigger_auto_calculate_rates ON currency_exchange_rates;
CREATE TRIGGER trigger_auto_calculate_rates
  BEFORE INSERT OR UPDATE ON currency_exchange_rates
  FOR EACH ROW
  EXECUTE FUNCTION auto_calculate_buy_sell_rates();

-- Add comment to table for documentation
COMMENT ON COLUMN currency_exchange_rates.rate IS 'Mid-market rate (average)';
COMMENT ON COLUMN currency_exchange_rates.buy_rate IS 'Rate for buying foreign currency (higher, used for expenses)';
COMMENT ON COLUMN currency_exchange_rates.sell_rate IS 'Rate for selling foreign currency (lower, used for revenues)';
COMMENT ON COLUMN currency_exchange_rates.spread_percentage IS 'Bank/exchange spread percentage (typically 1-3%)';