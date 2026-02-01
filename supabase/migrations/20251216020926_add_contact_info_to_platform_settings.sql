/*
  # Add Contact Information to Platform Settings

  1. Changes
    - Add contact_email field for the contact page
    - Add guinea_phone and morocco_phone for country-specific contact numbers
    - Add guinea_address and morocco_address for country-specific office addresses
    - Add guinea_region and morocco_region for geographical information
    
  2. Purpose
    - Centralize contact page configuration in platform settings
    - Allow portal admins to manage contact information from admin panel
    - Support multi-country contact information
*/

-- Add contact information fields to platform_settings
ALTER TABLE platform_settings
  ADD COLUMN IF NOT EXISTS contact_email text DEFAULT 'contact@lengo360.com',
  ADD COLUMN IF NOT EXISTS guinea_phone text DEFAULT '+224 620 00 00 00',
  ADD COLUMN IF NOT EXISTS morocco_phone text DEFAULT '+212 5XX XX XX XX',
  ADD COLUMN IF NOT EXISTS guinea_address text DEFAULT 'Conakry, Guinée',
  ADD COLUMN IF NOT EXISTS morocco_address text DEFAULT 'Casablanca, Maroc',
  ADD COLUMN IF NOT EXISTS guinea_region text DEFAULT 'Afrique de l''Ouest',
  ADD COLUMN IF NOT EXISTS morocco_region text DEFAULT 'Afrique du Nord';

-- Update the existing row with default values if it exists
UPDATE platform_settings
SET 
  contact_email = COALESCE(contact_email, 'contact@lengo360.com'),
  guinea_phone = COALESCE(guinea_phone, '+224 620 00 00 00'),
  morocco_phone = COALESCE(morocco_phone, '+212 5XX XX XX XX'),
  guinea_address = COALESCE(guinea_address, 'Conakry, Guinée'),
  morocco_address = COALESCE(morocco_address, 'Casablanca, Maroc'),
  guinea_region = COALESCE(guinea_region, 'Afrique de l''Ouest'),
  morocco_region = COALESCE(morocco_region, 'Afrique du Nord')
WHERE id IS NOT NULL;