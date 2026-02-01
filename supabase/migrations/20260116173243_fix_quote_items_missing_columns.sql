/*
  # Fix quote_items table - Add missing columns

  1. Changes
    - Add `item_type` column to distinguish between products and services
    - Add `name` column for the item name
    - Add `discount_rate` column for item-level discounts
    - Add `total` column for the total amount (including tax and discount)
    - Add `order_index` column for maintaining item order

  2. Purpose
    - Fix 400 error when creating quote items due to missing columns
    - Restore columns that were in the original migration but lost in consolidation
*/

-- Add item_type column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_items' AND column_name = 'item_type'
  ) THEN
    ALTER TABLE quote_items ADD COLUMN item_type text NOT NULL DEFAULT 'product';
  END IF;
END $$;

-- Add name column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_items' AND column_name = 'name'
  ) THEN
    ALTER TABLE quote_items ADD COLUMN name text NOT NULL DEFAULT '';
  END IF;
END $$;

-- Add discount_rate column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_items' AND column_name = 'discount_rate'
  ) THEN
    ALTER TABLE quote_items ADD COLUMN discount_rate numeric(5,2) NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Add total column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_items' AND column_name = 'total'
  ) THEN
    ALTER TABLE quote_items ADD COLUMN total numeric(15,2) NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Add order_index column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_items' AND column_name = 'order_index'
  ) THEN
    ALTER TABLE quote_items ADD COLUMN order_index integer NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Add or update item_type constraint
DO $$
BEGIN
  ALTER TABLE quote_items DROP CONSTRAINT IF EXISTS quote_items_item_type_check;
  ALTER TABLE quote_items ADD CONSTRAINT quote_items_item_type_check 
    CHECK (item_type IN ('product', 'service'));
END $$;

-- Create index on order_index for better query performance
CREATE INDEX IF NOT EXISTS idx_quote_items_order_index ON quote_items(quote_id, order_index);
