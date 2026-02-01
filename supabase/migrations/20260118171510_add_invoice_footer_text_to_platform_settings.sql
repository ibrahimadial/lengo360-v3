/*
  # Add invoice footer text to platform settings

  1. Changes
    - Add `invoice_footer_text` column to `platform_settings` table
    - Set default value to 'By Lengo360'
    - Portal admins can customize this text and it will appear on all generated invoices
*/

-- Add invoice footer text column
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS invoice_footer_text text DEFAULT 'By Lengo360';

-- Update existing row with default value if exists
UPDATE platform_settings
SET invoice_footer_text = 'By Lengo360'
WHERE invoice_footer_text IS NULL;
