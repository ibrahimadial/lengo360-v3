/*
  # Add prospect-specific fields to customers table
  
  1. New Columns
    - `siret` (text) - French business registration number
    - `estimated_value` (numeric) - Estimated value of the prospect deal
    - `probability` (integer) - Probability of conversion (0-100)
    - `expected_close_date` (date) - Expected closing date for the prospect
    - `source` (text) - Source of the prospect (referral, website, etc.)
  
  2. Notes
    - These fields are optional and mainly used for prospects
    - They can also be useful for tracking client acquisition data
*/

-- Add prospect-specific fields to customers table
ALTER TABLE customers ADD COLUMN IF NOT EXISTS siret TEXT;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS estimated_value NUMERIC(15, 2);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS probability INTEGER CHECK (probability >= 0 AND probability <= 100);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS expected_close_date DATE;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS source TEXT;

-- Add index for probability to quickly find high-probability prospects
CREATE INDEX IF NOT EXISTS idx_customers_probability ON customers(probability) WHERE status = 'prospect';

-- Add index for expected_close_date to track upcoming prospects
CREATE INDEX IF NOT EXISTS idx_customers_expected_close_date ON customers(expected_close_date) WHERE status = 'prospect';
