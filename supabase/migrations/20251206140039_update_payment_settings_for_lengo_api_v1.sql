/*
  # Update payment_settings for Lengo Pay API v1 (App)
  
  1. Changes
    - Add proper Lengo Pay API v1 fields for invoice payments
    - `lengo_pay_license_key` - License key for Basic Auth
    - `lengo_pay_website_id` - Website ID for the app
    - `lengo_pay_base_url` - Base URL (default: https://portal.lengopay.com)
    - `lengo_pay_callback_url` - Callback URL for payment notifications
    - `lengo_pay_api_version` - API version (v1 for app, v2 for portal)
    
  2. Important Notes
    - This is for CLIENT INVOICE PAYMENTS using API v1
    - API Endpoint: POST https://portal.lengopay.com/api/v1/payments
    - Authentication: Basic Auth with license_key
    - Different from portal subscriptions which use API v2
*/

-- Add Lengo Pay API v1 fields to payment_settings
DO $$
BEGIN
  -- Add license_key if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_license_key'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_license_key text;
  END IF;
  
  -- Add website_id if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_website_id'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_website_id text;
  END IF;
  
  -- Add base_url if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_base_url'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_base_url text DEFAULT 'https://portal.lengopay.com';
  END IF;
  
  -- Add callback_url if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_callback_url'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_callback_url text;
  END IF;
  
  -- Add api_version if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payment_settings' AND column_name = 'lengo_pay_api_version'
  ) THEN
    ALTER TABLE payment_settings ADD COLUMN lengo_pay_api_version text DEFAULT 'v1';
  END IF;
END $$;
