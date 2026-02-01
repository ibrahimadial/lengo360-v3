/*
  # Fix orders table - Add missing columns

  1. Changes
    - Add `description` column (text)
    - Add `expected_delivery_date` column (date)
    - Add `actual_delivery_date` column (date)
    - Add `discount_amount` column (numeric)
    - Add `shipping_cost` column (numeric)
    - Add `currency` column (text, default GNF)
    - Add `payment_method` column (text)
    - Add `payment_status` column (text, default unpaid)
    - Add `shipping_address` column (text)
    - Add `shipping_city` column (text)
    - Add `shipping_country` column (text, default Guinée)
    - Add `internal_notes` column (text)
    - Add `tracking_number` column (text)
    - Add `created_by` column (uuid)
    - Add `supplier_id` column (uuid)
  
  2. Security
    - No RLS changes, existing policies remain
*/

-- Add missing columns to orders table
DO $$
BEGIN
  -- Add description column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'description'
  ) THEN
    ALTER TABLE orders ADD COLUMN description text;
  END IF;

  -- Add expected_delivery_date column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'expected_delivery_date'
  ) THEN
    ALTER TABLE orders ADD COLUMN expected_delivery_date date;
  END IF;

  -- Add actual_delivery_date column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'actual_delivery_date'
  ) THEN
    ALTER TABLE orders ADD COLUMN actual_delivery_date date;
  END IF;

  -- Add discount_amount column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'discount_amount'
  ) THEN
    ALTER TABLE orders ADD COLUMN discount_amount numeric(15,2) NOT NULL DEFAULT 0;
  END IF;

  -- Add shipping_cost column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'shipping_cost'
  ) THEN
    ALTER TABLE orders ADD COLUMN shipping_cost numeric(15,2) NOT NULL DEFAULT 0;
  END IF;

  -- Add currency column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'currency'
  ) THEN
    ALTER TABLE orders ADD COLUMN currency text NOT NULL DEFAULT 'GNF';
  END IF;

  -- Add payment_method column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'payment_method'
  ) THEN
    ALTER TABLE orders ADD COLUMN payment_method text;
  END IF;

  -- Add payment_status column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'payment_status'
  ) THEN
    ALTER TABLE orders ADD COLUMN payment_status text NOT NULL DEFAULT 'unpaid';
  END IF;

  -- Add shipping_address column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'shipping_address'
  ) THEN
    ALTER TABLE orders ADD COLUMN shipping_address text;
  END IF;

  -- Add shipping_city column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'shipping_city'
  ) THEN
    ALTER TABLE orders ADD COLUMN shipping_city text;
  END IF;

  -- Add shipping_country column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'shipping_country'
  ) THEN
    ALTER TABLE orders ADD COLUMN shipping_country text DEFAULT 'Guinée';
  END IF;

  -- Add internal_notes column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'internal_notes'
  ) THEN
    ALTER TABLE orders ADD COLUMN internal_notes text;
  END IF;

  -- Add tracking_number column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'tracking_number'
  ) THEN
    ALTER TABLE orders ADD COLUMN tracking_number text;
  END IF;

  -- Add created_by column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE orders ADD COLUMN created_by uuid REFERENCES auth.users(id);
  END IF;

  -- Add supplier_id column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'supplier_id'
  ) THEN
    ALTER TABLE orders ADD COLUMN supplier_id uuid REFERENCES customers(id) ON DELETE RESTRICT;
  END IF;
END $$;

-- Add constraints if they don't exist
DO $$
BEGIN
  -- Add check constraint for payment_status
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'orders_payment_status_check'
  ) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_payment_status_check 
      CHECK (payment_status IN ('unpaid', 'partial', 'paid'));
  END IF;
END $$;

-- Create indexes for new foreign keys
CREATE INDEX IF NOT EXISTS idx_orders_supplier_id ON orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON orders(created_by);