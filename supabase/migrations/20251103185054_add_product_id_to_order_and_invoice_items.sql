/*
  # Add product_id to order_items and invoice_items tables

  1. Changes
    - Add `product_id` field to `order_items` table to link order items to products/services
    - Add `product_id` field to `invoice_items` table to link invoice items to products/services
    - This allows tracking which products/services are included in orders and invoices
    - Makes it possible to generate comprehensive statistics across the entire sales cycle

  2. Notes
    - The product_id is optional (nullable) because items can also be custom items not from the products catalog
    - This maintains backward compatibility with existing items
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'product_id'
  ) THEN
    ALTER TABLE order_items 
    ADD COLUMN product_id uuid REFERENCES products(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoice_items' AND column_name = 'product_id'
  ) THEN
    ALTER TABLE invoice_items 
    ADD COLUMN product_id uuid REFERENCES products(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_invoice_items_product_id ON invoice_items(product_id);
  END IF;
END $$;