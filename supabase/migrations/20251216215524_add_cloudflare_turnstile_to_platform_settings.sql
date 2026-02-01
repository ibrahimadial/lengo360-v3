/*
  # Add Cloudflare Turnstile Settings

  1. Changes
    - Add `turnstile_site_key` to platform_settings for public key
    - Add `turnstile_secret_key` to platform_settings for verification
    - Add `turnstile_enabled` to enable/disable protection

  2. Security
    - No RLS changes needed (uses existing platform_settings policies)
*/

DO $$
BEGIN
  -- Add turnstile_enabled column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'turnstile_enabled'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN turnstile_enabled BOOLEAN DEFAULT false;
  END IF;

  -- Add turnstile_site_key column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'turnstile_site_key'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN turnstile_site_key TEXT;
  END IF;

  -- Add turnstile_secret_key column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'turnstile_secret_key'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN turnstile_secret_key TEXT;
  END IF;
END $$;