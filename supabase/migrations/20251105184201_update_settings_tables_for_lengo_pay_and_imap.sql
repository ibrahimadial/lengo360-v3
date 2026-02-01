/*
  # Update Settings Tables for Lengo Pay and IMAP

  1. Changes to payment_settings table
    - Add Lengo Pay fields
    - Remove old payment provider fields
    
  2. Changes to email_settings table
    - Add IMAP configuration fields

  3. Security
    - Maintain existing RLS policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_enabled'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_enabled boolean DEFAULT false;
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_api_key text;
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_secret_key text;
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_merchant_id text;
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_webhook_url text;
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_environment text DEFAULT 'sandbox';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'email_settings' AND column_name = 'imap_host'
  ) THEN
    ALTER TABLE email_settings ADD COLUMN imap_host text;
    ALTER TABLE email_settings ADD COLUMN imap_port integer DEFAULT 993;
    ALTER TABLE email_settings ADD COLUMN imap_username text;
    ALTER TABLE email_settings ADD COLUMN imap_password text;
    ALTER TABLE email_settings ADD COLUMN imap_encryption text DEFAULT 'ssl';
  END IF;
END $$;