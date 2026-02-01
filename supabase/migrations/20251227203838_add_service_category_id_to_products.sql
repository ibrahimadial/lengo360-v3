/*
  # Add service_category_id column to products table

  1. Changes
    - Add service_category_id column to products table
    - Add foreign key constraint to service_categories table
    - Create index for better query performance
    - Migrate existing service category references

  2. Notes
    - Products use category_id for product categories
    - Services use service_category_id for service categories
    - This allows separate category management for products and services
*/

-- Add service_category_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'products' 
    AND column_name = 'service_category_id'
  ) THEN
    ALTER TABLE products ADD COLUMN service_category_id uuid;
  END IF;
END $$;

-- Add foreign key constraint if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'products_service_category_id_fkey'
  ) THEN
    ALTER TABLE products 
    ADD CONSTRAINT products_service_category_id_fkey 
    FOREIGN KEY (service_category_id) REFERENCES service_categories(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create index if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE indexname = 'idx_products_service_category_id'
  ) THEN
    CREATE INDEX idx_products_service_category_id ON products(service_category_id);
  END IF;
END $$;

-- Migrate category_id to service_category_id for services
UPDATE products 
SET service_category_id = category_id,
    category_id = NULL
WHERE type = 'service' AND category_id IS NOT NULL AND service_category_id IS NULL;
