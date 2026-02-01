/*
  # Add Lengo Pay Settings to payment_settings

  1. Changes
    - Add `lengo_pay_enabled` boolean field to enable/disable Lengo Pay
    - Add `lengo_pay_license_key` text field for API authentication
    - Add `lengo_pay_website_id` text field for website identification
    - Add `lengo_pay_callback_url` text field for payment status callbacks

  2. Notes
    - No RLS changes needed as the table already has proper policies
    - Fields are optional and default to disabled/null
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_enabled'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_enabled boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_license_key'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_license_key text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_website_id'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_website_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_callback_url'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_callback_url text;
  END IF;
END $$;
