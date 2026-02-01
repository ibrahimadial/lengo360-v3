/*
  # Add Email Provider Fields to Platform Settings

  1. Changes
    - Add provider field to track active email provider
    - Add AWS credentials fields for Amazon SES
    - Add Elastic Mail API key field
    - Add AWS region field
    - Add sender information fields

  2. Purpose
    - Store email provider configuration for the portal
    - Allow portal admins to configure email settings
*/

DO $$
BEGIN
  -- Provider field
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'email_provider'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN email_provider text DEFAULT 'none' CHECK (email_provider IN ('none', 'elastic_mail', 'amazon_ses'));
  END IF;

  -- AWS credentials
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'aws_access_key_id'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN aws_access_key_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'aws_secret_access_key'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN aws_secret_access_key text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'aws_region'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN aws_region text DEFAULT 'us-east-1';
  END IF;

  -- Elastic Mail
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'elastic_mail_api_key'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN elastic_mail_api_key text;
  END IF;

  -- Sender information
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'sender_email'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN sender_email text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_settings' AND column_name = 'sender_name'
  ) THEN
    ALTER TABLE platform_settings ADD COLUMN sender_name text;
  END IF;
END $$;
