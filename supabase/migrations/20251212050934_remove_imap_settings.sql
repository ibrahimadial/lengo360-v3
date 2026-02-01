/*
  # Remove IMAP Settings from Email Configuration

  1. Changes
    - Remove IMAP-related columns from email_settings table
      - `imap_host`
      - `imap_port`
      - `imap_username`
      - `imap_password`
      - `imap_encryption`

  2. Notes
    - This migration removes email reception (IMAP) functionality
    - Only SMTP (sending) functionality will remain
    - Used for sending invoices, quotes, and payment links
*/

ALTER TABLE email_settings
  DROP COLUMN IF EXISTS imap_host,
  DROP COLUMN IF EXISTS imap_port,
  DROP COLUMN IF EXISTS imap_username,
  DROP COLUMN IF EXISTS imap_password,
  DROP COLUMN IF EXISTS imap_encryption;
