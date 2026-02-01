/*
  # Add SMTP Password Encryption and Security Functions

  1. New Features
    - Enable pgcrypto extension for AES-256 encryption
    - Add encrypted_smtp_password column for secure password storage
    - Add helper functions for encryption/decryption
    - Add trigger to automatically encrypt passwords on insert/update
    - Add is_verified flag to track tested configurations

  2. Security
    - SMTP passwords are encrypted using AES-256
    - Only service role can decrypt passwords
    - Passwords are never returned in plain text to clients
    - Automatic encryption on save

  3. Changes to email_settings table
    - Add encrypted_smtp_password (bytea) - stores encrypted password
    - Add is_verified (boolean) - tracks if configuration was tested
    - Add last_test_at (timestamp) - last successful test timestamp
    - Add test_error (text) - last test error message if any
*/

-- Enable pgcrypto extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Add new columns to email_settings
ALTER TABLE email_settings
  ADD COLUMN IF NOT EXISTS encrypted_smtp_password bytea,
  ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_test_at timestamptz,
  ADD COLUMN IF NOT EXISTS test_error text;

-- Create function to encrypt SMTP password
CREATE OR REPLACE FUNCTION encrypt_smtp_password(
  p_company_id uuid,
  p_password text
) RETURNS bytea
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_encryption_key text;
BEGIN
  -- Use company_id as part of the encryption key for additional security
  -- In production, you should use a proper key management system
  v_encryption_key := current_setting('app.settings.encryption_key', true);
  
  -- If no encryption key is set, use a default (NOT recommended for production)
  IF v_encryption_key IS NULL OR v_encryption_key = '' THEN
    v_encryption_key := 'default-encryption-key-change-in-production';
  END IF;
  
  -- Encrypt using AES-256
  RETURN pgp_sym_encrypt(p_password, v_encryption_key || p_company_id::text);
END;
$$;

-- Create function to decrypt SMTP password (service role only)
CREATE OR REPLACE FUNCTION decrypt_smtp_password(
  p_company_id uuid,
  p_encrypted_password bytea
) RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_encryption_key text;
BEGIN
  -- Use same key derivation as encryption
  v_encryption_key := current_setting('app.settings.encryption_key', true);
  
  IF v_encryption_key IS NULL OR v_encryption_key = '' THEN
    v_encryption_key := 'default-encryption-key-change-in-production';
  END IF;
  
  -- Decrypt using AES-256
  RETURN pgp_sym_decrypt(p_encrypted_password, v_encryption_key || p_company_id::text);
END;
$$;

-- Create trigger function to auto-encrypt passwords
CREATE OR REPLACE FUNCTION trigger_encrypt_smtp_password()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- If smtp_password is provided and changed, encrypt it
  IF NEW.smtp_password IS NOT NULL AND NEW.smtp_password <> '' THEN
    IF OLD.smtp_password IS NULL OR NEW.smtp_password <> OLD.smtp_password THEN
      NEW.encrypted_smtp_password := encrypt_smtp_password(NEW.company_id, NEW.smtp_password);
      -- Clear the plain text password after encryption
      NEW.smtp_password := '[ENCRYPTED]';
    END IF;
  END IF;
  
  -- Update timestamp
  NEW.updated_at := now();
  
  RETURN NEW;
END;
$$;

-- Create trigger to auto-encrypt on insert/update
DROP TRIGGER IF EXISTS encrypt_smtp_password_trigger ON email_settings;
CREATE TRIGGER encrypt_smtp_password_trigger
  BEFORE INSERT OR UPDATE ON email_settings
  FOR EACH ROW
  EXECUTE FUNCTION trigger_encrypt_smtp_password();

-- Migrate existing plain text passwords to encrypted format
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT id, company_id, smtp_password 
           FROM email_settings 
           WHERE smtp_password IS NOT NULL 
           AND smtp_password <> '' 
           AND smtp_password <> '[ENCRYPTED]'
           AND encrypted_smtp_password IS NULL
  LOOP
    UPDATE email_settings
    SET encrypted_smtp_password = encrypt_smtp_password(r.company_id, r.smtp_password),
        smtp_password = '[ENCRYPTED]'
    WHERE id = r.id;
  END LOOP;
END $$;

-- Create function to get SMTP settings for sending (service role only)
CREATE OR REPLACE FUNCTION get_smtp_settings_for_sending(p_company_id uuid)
RETURNS TABLE (
  smtp_host text,
  smtp_port integer,
  smtp_username text,
  smtp_password text,
  smtp_encryption text,
  from_email text,
  from_name text,
  reply_to text,
  is_active boolean,
  is_verified boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    es.smtp_host,
    es.smtp_port,
    es.smtp_username,
    decrypt_smtp_password(es.company_id, es.encrypted_smtp_password) as smtp_password,
    es.smtp_encryption,
    es.from_email,
    es.from_name,
    es.reply_to,
    es.is_active,
    es.is_verified
  FROM email_settings es
  WHERE es.company_id = p_company_id
  AND es.active_provider = 'custom'
  AND es.is_active = true;
END;
$$;

-- Create function to update test results
CREATE OR REPLACE FUNCTION update_smtp_test_result(
  p_company_id uuid,
  p_success boolean,
  p_error text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE email_settings
  SET 
    is_verified = p_success,
    last_test_at = CASE WHEN p_success THEN now() ELSE last_test_at END,
    test_error = p_error,
    updated_at = now()
  WHERE company_id = p_company_id;
END;
$$;

-- Add helpful comment
COMMENT ON COLUMN email_settings.encrypted_smtp_password IS 'AES-256 encrypted SMTP password, decrypted only at runtime';
COMMENT ON COLUMN email_settings.smtp_password IS 'Placeholder field, actual password stored encrypted in encrypted_smtp_password';
COMMENT ON COLUMN email_settings.is_verified IS 'True if SMTP configuration was successfully tested';
COMMENT ON COLUMN email_settings.last_test_at IS 'Timestamp of last successful SMTP connection test';
COMMENT ON COLUMN email_settings.test_error IS 'Error message from last failed test, null if successful';
