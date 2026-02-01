/*
  # Fix quotes table - Add missing columns

  1. Changes
    - Add `description` column for quote description
    - Add `valid_until` column for quote validity period
    - Add `currency` column for quote currency
    - Add `payment_terms` column for payment terms
    - Add `discount_amount` column for total discount
    - Add `signed_date` column for signature date
    - Add `invoiced_date` column for invoice creation date

  2. Purpose
    - Fix 400 error when creating quotes due to missing columns
    - Ensure all quote fields used in the application are present in the database
*/

-- Add description column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'description'
  ) THEN
    ALTER TABLE quotes ADD COLUMN description text;
  END IF;
END $$;

-- Add valid_until column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'valid_until'
  ) THEN
    ALTER TABLE quotes ADD COLUMN valid_until date;
  END IF;
END $$;

-- Add currency column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'currency'
  ) THEN
    ALTER TABLE quotes ADD COLUMN currency text NOT NULL DEFAULT 'GNF';
  END IF;
END $$;

-- Add payment_terms column if it doesn't exist (already added by previous migration but checking)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'payment_terms'
  ) THEN
    ALTER TABLE quotes ADD COLUMN payment_terms text DEFAULT '30 jours';
  END IF;
END $$;

-- Add discount_amount column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'discount_amount'
  ) THEN
    ALTER TABLE quotes ADD COLUMN discount_amount numeric(15,2) NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Add signed_date column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'signed_date'
  ) THEN
    ALTER TABLE quotes ADD COLUMN signed_date date;
  END IF;
END $$;

-- Add invoiced_date column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quotes' AND column_name = 'invoiced_date'
  ) THEN
    ALTER TABLE quotes ADD COLUMN invoiced_date date;
  END IF;
END $$;

-- Update status constraint to include all possible statuses
DO $$
BEGIN
  ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_status_check;
  ALTER TABLE quotes ADD CONSTRAINT quotes_status_check 
    CHECK (status IN ('draft', 'sent', 'accepted', 'rejected', 'expired', 'signed', 'invoiced', 'closed'));
END $$;
