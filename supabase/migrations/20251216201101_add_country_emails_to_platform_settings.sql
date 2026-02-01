/*
  # Add Email Fields for Country-Specific Contact Information

  1. Changes
    - Add `guinea_email` column to `platform_settings` table
    - Add `morocco_email` column to `platform_settings` table
    - Default values:
      - Guinea: contact@lengo360.com
      - Morocco: contact.ma@lengo360.com

  2. Purpose
    - Allow platform administrators to configure separate email addresses for different country offices
    - Display country-specific contact information on the public Contact page
*/

-- Add email columns for Guinea and Morocco
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS guinea_email text DEFAULT 'contact@lengo360.com',
ADD COLUMN IF NOT EXISTS morocco_email text DEFAULT 'contact.ma@lengo360.com';

-- Add helpful comment
COMMENT ON COLUMN platform_settings.guinea_email IS 'Email de contact pour le bureau en Guinée';
COMMENT ON COLUMN platform_settings.morocco_email IS 'Email de contact pour le bureau au Maroc';
