/*
  # Add product_id to quote_items table

  1. Changes
    - Add `product_id` field to `quote_items` table to link quote items to products/services
    - This allows tracking which products/services are included in quotes
    - Makes it possible to generate statistics on product/service sales

  2. Notes
    - The product_id is optional (nullable) because quote items can also be custom items not from the products catalog
    - This maintains backward compatibility with existing quote items
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_items' AND column_name = 'product_id'
  ) THEN
    ALTER TABLE quote_items 
    ADD COLUMN product_id uuid REFERENCES products(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_quote_items_product_id ON quote_items(product_id);
  END IF;
END $$;