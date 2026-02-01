/*
  # Add Base Currency to Subscription Plans

  1. Changes
    - Add `base_currency` column to subscription_plans table
    - Set default value to 'GNF' (Franc Guinéen)
    
  2. Notes
    - All subscription plan prices are stored in GNF by default
    - Currency conversion will be applied on the frontend based on visitor location
    - This allows consistent pricing across all markets with automatic conversion
*/

-- Add base_currency column to subscription_plans
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscription_plans' AND column_name = 'base_currency'
  ) THEN
    ALTER TABLE subscription_plans ADD COLUMN base_currency text DEFAULT 'GNF';
  END IF;
END $$;

-- Update existing plans to set base_currency
UPDATE subscription_plans 
SET base_currency = 'GNF' 
WHERE base_currency IS NULL;